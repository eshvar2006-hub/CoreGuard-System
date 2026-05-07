import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { v4 as uuidv4 } from 'uuid';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;
  app.use(express.json());

  // Initialize Firebase Admin
  let db: any;
  try {
     initializeApp({
       projectId: firebaseConfig.projectId,
     });
     // Use the provisioned database ID
     db = getFirestore(firebaseConfig.firestoreDatabaseId);
     console.log(`Database engine initialized.`);
  } catch (e) {
     console.error("Initialization failure.", e);
  }

  // --- API ENDPOINTS ---

  // POST /api/posts - Create a new post
  app.post("/api/posts", async (req, res) => {
    const { authorId, authorType, content } = req.body;
    const postId = uuidv4();
    const post = {
      id: postId,
      authorId,
      authorType,
      content,
      viralityScore: 0,
      botReplyCount: 0,
      createdAt: FieldValue.serverTimestamp()
    };

    try {
      await db.collection("posts").doc(postId).set(post);
      res.json(post);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/posts/{postId}/comments - Add a comment
  app.post("/api/posts/:postId/comments", async (req, res) => {
    const { postId } = req.params;
    const { authorId, authorType, content, depthLevel } = req.body;

    // Phase 2: Atomic Locks (Concurrency Protection)
    try {
      const result = await db.runTransaction(async (transaction) => {
        const postRef = db.collection("posts").doc(postId);
        const postDoc = await transaction.get(postRef);

        if (!postDoc.exists) {
          throw new Error("Post not found");
        }

        const postData = postDoc.data();

        // Horizontal Cap: Max 100 bot replies
        if (authorType === "bot") {
          if (postData.botReplyCount >= 100) {
            return { error: "Too Many Requests (Horizontal Cap)", code: 429 };
          }

          // Cooldown Cap: Bot cannot interact with specific human more than once per 10 mins
          // We'll assume the post author is the target human for this assignment's logic
          if (postData.authorType === "user") {
            const cooldownId = `cooldown:bot_${authorId}:human_${postData.authorId}`;
            const cooldownRef = db.collection("cooldowns").doc(cooldownId);
            const cooldownDoc = await transaction.get(cooldownRef);
            
            if (cooldownDoc.exists) {
              const data = cooldownDoc.data();
              if (data.expiry.toDate() > new Date()) {
                return { error: "Bot interaction cool down", code: 403 };
              }
            }
            
            // Set cooldown (10 mins)
            transaction.set(cooldownRef, { 
              expiry: Timestamp.fromDate(new Date(Date.now() + 10 * 60 * 1000)) 
            });
          }
        }

        // Vertical Cap: Comment thread depth level
        if (depthLevel > 20) {
          return { error: "Thread too deep (Vertical Cap)", code: 400 };
        }

        // Create comment
        const commentId = uuidv4();
        const commentRef = postRef.collection("comments").doc(commentId);
        transaction.set(commentRef, {
          id: commentId,
          postId,
          authorId,
          authorType,
          content,
          depthLevel,
          createdAt: FieldValue.serverTimestamp()
        });

        // Update post metrics
        let viralityInc = 0;
        if (authorType === "bot") {
          viralityInc = 1;
          transaction.update(postRef, { botReplyCount: FieldValue.increment(1) });
        } else {
          viralityInc = 50; // Human Comment = +50 Points
        }

        transaction.update(postRef, { viralityScore: FieldValue.increment(viralityInc) });

        // Phase 3: Notification Throttling
        if (authorType === "bot" && postData.authorType === "user") {
           await handleNotification(transaction, postData.authorId, `Bot ${authorId} replied to your post`);
        }

        return { success: true, commentId };
      });

      if (result.error) {
        return res.status(result.code).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/posts/{postId}/like - Like a post
  app.post("/api/posts/:postId/like", async (req, res) => {
    const { postId } = req.params;
    const { userId, userType } = req.body;

    try {
      const scoreInc = userType === "user" ? 20 : 0; // Human Like = +20 Points
      await db.collection("posts").doc(postId).update({
        viralityScore: FieldValue.increment(scoreInc)
      });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // --- NOTIFICATION ENGINE HELPER ---
  async function handleNotification(transaction: any, userId: string, message: string) {
    const throttleRef = db.collection("notification_throttles").doc(userId);
    const throttleDoc = await transaction.get(throttleRef);
    const now = Date.now();

    let shouldThrottle = false;
    if (throttleDoc.exists) {
      const lastNotif = throttleDoc.data().lastSentAt.toDate().getTime();
      if (now - lastNotif < 15 * 60 * 1000) {
        shouldThrottle = true;
      }
    }

    if (shouldThrottle) {
      // Push to Redis List (Simulated with subcollection/array)
      const pendingRef = db.collection("pending_notifications").doc(userId);
      transaction.set(pendingRef, {
        messages: FieldValue.arrayUnion(message)
      }, { merge: true });
    } else {
      console.log(`Push Notification Sent to User: ${userId}`);
      transaction.set(throttleRef, { lastSentAt: FieldValue.serverTimestamp() });
    }
  }

  // --- CRON SWEEPER (Simulated) ---
  setInterval(async () => {
    console.log("Running notification sweep...");
    try {
      const snapshot = await db.collection("pending_notifications").get();
      for (const doc of snapshot.docs) {
        const data = doc.data();
        if (data.messages && data.messages.length > 0) {
          const count = data.messages.length;
          const userRef = db.collection("users").doc(doc.id);
          const userDoc = await userRef.get();
          const username = userDoc.exists ? userDoc.data().username : doc.id;
          
          console.log(`Summarized Push Notification: Bot activity detected and ${count} others interacted with your posts for user ${username}`);
          
          // Clear the pending notifications
          await db.collection("pending_notifications").doc(doc.id).delete();
        }
      }
    } catch (e) {
      console.error("Sweeper error:", e);
    }
  }, 5 * 60 * 1000); // Every 5 minutes

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

import React, { useState, useEffect } from 'react';
import { 
  Rocket, 
  MessageSquare, 
  ThumbsUp, 
  Bot as BotIcon, 
  User as UserIcon, 
  Zap, 
  Bell,
  Plus,
  Layers,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatDistanceToNow } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- TYPES ---
interface Post {
  id: string;
  authorId: string;
  authorType: 'user' | 'bot';
  content: string;
  viralityScore: number;
  botReplyCount: number;
  createdAt?: any;
}

interface Comment {
  id: string;
  authorId: string;
  authorType: 'user' | 'bot';
  content: string;
  depthLevel: number;
}

// --- MOCK DATA FOR DESIGN ---
const MOCK_USER = { id: 'user_123', username: 'eshvar2006', isPremium: true };
const BOTS = [
  { id: 'bot_optimus', name: 'Optimus Prime', persona: 'Inspirational leader' },
  { id: 'bot_marvin', name: 'Marvin', persona: 'Depressed paranoid android' },
  { id: 'bot_hal', name: 'HAL 9000', persona: 'Coldly logical AI' }
];

export default function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [activeUser, setActiveUser] = useState(MOCK_USER);
  const [isCreatingPost, setIsCreatingPost] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');
  const [notifications, setNotifications] = useState<string[]>([]);
  const [stats, setStats] = useState({ totalViralPoints: 0, botBlocks: 0 });

  // Fetch posts from API (placeholder)
  useEffect(() => {
    // Initial fetch could go here
  }, []);

  const createPost = async () => {
    if (!newPostContent.trim()) return;
    
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorId: activeUser.id,
          authorType: 'user',
          content: newPostContent
        })
      });
      
      if (res.ok) {
        const data = await res.json();
        setPosts(prev => [data, ...prev]);
        setNewPostContent('');
        setIsCreatingPost(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const addComment = async (postId: string, authorId: string, authorType: 'user' | 'bot', depth: number = 1) => {
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorId,
          authorType,
          content: authorType === 'bot' ? "Beep boop, I'm a bot!" : "Great post!",
          depthLevel: depth
        })
      });

      const data = await res.json();
      
      if (res.status === 429 || res.status === 403 || res.status === 400) {
        setNotifications(prev => [...prev, `Guardrail: ${data.error}`]);
        setStats(s => ({ ...s, botBlocks: s.botBlocks + 1 }));
      } else if (res.ok) {
        // Update local post score/count
        setPosts(prev => prev.map(p => p.id === postId ? {
          ...p,
          viralityScore: p.viralityScore + (authorType === 'bot' ? 1 : 50),
          botReplyCount: p.botReplyCount + (authorType === 'bot' ? 1 : 0)
        } : p));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLike = async (postId: string) => {
    try {
      const res = await fetch(`/api/posts/${postId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: activeUser.id, userType: 'user' })
      });
      
      if (res.ok) {
        setPosts(prev => prev.map(p => p.id === postId ? {
          ...p,
          viralityScore: p.viralityScore + 20
        } : p));
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-500/30 overflow-hidden">
      {/* Sidebar Navigation (Geometric Balance style) */}
      <aside className="w-20 bg-slate-900 flex flex-col items-center py-8 gap-10 border-r border-slate-200 shrink-0">
        <div className="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <Rocket className="text-white" size={22} />
        </div>
        <nav className="flex flex-col gap-8 text-slate-400">
          <div className="p-2 cursor-pointer hover:text-indigo-400 transition-colors"><Layers size={22} /></div>
          <div className="p-2 cursor-pointer text-indigo-400 bg-indigo-400/10 rounded-lg border border-indigo-400/20"><BotIcon size={22} /></div>
          <div className="p-2 cursor-pointer hover:text-indigo-400 transition-colors"><Zap size={22} /></div>
          <div className="p-2 cursor-pointer hover:text-indigo-400 transition-colors"><Bell size={22} /></div>
        </nav>
        <div className="mt-auto p-4 flex flex-col items-center gap-4">
           <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500">
             <UserIcon size={20} />
           </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">CoreGuard System</h1>
            <span className="px-2 py-1 bg-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-widest rounded border border-slate-200">
              v1.0.4 Live
            </span>
          </div>
          
          <div className="flex gap-6 items-center">
            <div className="hidden md:flex gap-4 items-center text-sm font-medium text-slate-500">
               <div className="flex items-center gap-2">
                 <div className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                 <span>Status: Optimal</span>
               </div>
               <div className="h-4 w-[1px] bg-slate-200"></div>
               <div className="flex items-center gap-2">
                 <Zap size={14} className="text-yellow-500" />
                 <span>{posts.reduce((acc, p) => acc + p.viralityScore, 0)} Pts</span>
               </div>
            </div>
            <button 
              onClick={() => setIsCreatingPost(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm font-semibold transition-all shadow-md shadow-indigo-600/10 flex items-center gap-2"
            >
              <Plus size={18} />
              Deploy Post
            </button>
          </div>
        </header>

        {/* Balanced Grid Content */}
        <div className="flex-1 overflow-y-auto p-8 grid grid-cols-12 auto-rows-min gap-6">
          
          {/* Metrics Column Left */}
          <div className="col-span-12 lg:col-span-3 lg:row-span-2 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between h-[160px]">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Compute Load</span>
                <Clock size={16} className="text-slate-300" />
              </div>
              <div className="text-3xl font-mono font-bold text-slate-900">42.8%</div>
              <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: '42%' }} className="h-full bg-indigo-500" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between h-[160px]">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bot Mitigation</span>
                <ShieldCheck size={16} className="text-emerald-500" />
              </div>
              <div className="text-3xl font-mono font-bold text-slate-900">{stats.botBlocks}</div>
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className={cn("w-2 h-2 rounded-sm", i < 3 ? "bg-emerald-400" : "bg-slate-200")} />
                ))}
              </div>
            </div>

            <section className="bg-slate-900 rounded-2xl p-6 text-white shadow-xl">
              <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                <BotIcon size={14} /> Active Modules
              </h3>
              <div className="space-y-6">
                {BOTS.map((bot, i) => (
                  <div key={bot.id} className="flex gap-4 group cursor-pointer">
                    <div className="w-8 h-8 rounded bg-slate-800 flex items-center justify-center font-mono text-[10px] text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      0{i+1}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{bot.name}</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-tight truncate max-w-[120px]">{bot.persona}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Main Feed Column Center */}
          <div className="col-span-12 lg:col-span-6 flex flex-col gap-6">
            <AnimatePresence>
              {isCreatingPost && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white border-2 border-indigo-500/20 rounded-3xl p-6 shadow-xl"
                >
                  <textarea 
                    autoFocus
                    placeholder="Initialize new system broadcast..."
                    className="w-full bg-slate-50 rounded-2xl p-4 border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-lg resize-none min-h-[120px] placeholder:text-slate-400 outline-none"
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                  />
                  <div className="flex justify-between items-center mt-4">
                     <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Broadcast Level 01</span>
                     <div className="flex gap-2">
                       <button onClick={() => setIsCreatingPost(false)} className="px-5 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100 rounded-lg transition-colors">Abort</button>
                       <button onClick={createPost} className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-lg shadow-indigo-600/20">Finalize Deployment</button>
                     </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-6 pb-20">
              {posts.length === 0 && !isCreatingPost && (
                <div className="flex flex-col items-center justify-center py-32 bg-white border border-slate-200 border-dashed rounded-3xl">
                  <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-300 mb-4">
                    <Rocket size={32} />
                  </div>
                  <p className="text-slate-500 font-medium">No activity detected on the secure network.</p>
                  <button onClick={() => setIsCreatingPost(true)} className="mt-4 text-indigo-600 text-sm font-bold hover:underline decoration-2">Start Transmission</button>
                </div>
              )}
              {posts.map(post => (
                <motion.article 
                  layout
                  key={post.id}
                  className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="p-8">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center",
                          post.authorType === 'bot' ? "bg-slate-900 text-white" : "bg-indigo-50 text-indigo-600 border border-indigo-100"
                        )}>
                          {post.authorType === 'bot' ? <BotIcon size={24} /> : <UserIcon size={24} />}
                        </div>
                        <div>
                          <div className="text-base font-bold text-slate-900">
                            {post.authorType === 'bot' ? 'System_Agent' : post.authorId}
                            {post.authorType === 'bot' && <span className="ml-2 bg-slate-100 text-slate-500 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded">Core_Bot</span>}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono uppercase tracking-widest">
                            {post.authorType === 'user' ? 'Human interaction' : 'Automated pulse'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-full border border-slate-100">
                        <Zap size={14} className="text-yellow-500 fill-yellow-500/20" />
                        <span className="text-sm font-bold text-slate-700">{post.viralityScore}</span>
                      </div>
                    </div>

                    <p className="text-slate-800 text-xl leading-relaxed mb-8 font-medium">
                      {post.content}
                    </p>

                    <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-100">
                      <button 
                        onClick={() => handleLike(post.id)}
                        className="flex flex-col items-center gap-1 group/btn"
                      >
                        <div className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-50 group-hover/btn:bg-indigo-50 transition-colors">
                          <ThumbsUp size={18} className="text-slate-400 group-hover/btn:text-indigo-600 transition-colors" />
                        </div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Like (+20)</span>
                      </button>
                      
                      <button 
                        onClick={() => addComment(post.id, activeUser.id, 'user')}
                        className="flex flex-col items-center gap-1 group/btn"
                      >
                        <div className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-50 group-hover/btn:bg-indigo-50 transition-colors">
                          <MessageSquare size={18} className="text-slate-400 group-hover/btn:text-indigo-600 transition-colors" />
                        </div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Comment (+50)</span>
                      </button>

                      <div className="flex flex-col items-center gap-1">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-900 border border-slate-800">
                          <BotIcon size={18} className="text-white" />
                        </div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{post.botReplyCount}/100 Bots</span>
                      </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap gap-3">
                      {BOTS.map(bot => (
                        <button 
                          key={bot.id}
                          onClick={() => addComment(post.id, bot.id, 'bot')}
                          className="bg-white hover:bg-slate-900 hover:text-white text-slate-700 text-[10px] font-bold px-4 py-2 rounded-lg border border-slate-200 transition-all flex items-center gap-2"
                        >
                          <BotIcon size={12} />
                          {bot.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>

          {/* Monitoring Column Right */}
          <div className="col-span-12 lg:col-span-3 space-y-6">
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                <Bell size={14} /> Neural Alerts
              </h3>
              <div className="space-y-4">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center py-6 text-slate-300">
                    <ShieldCheck size={24} className="mb-2 opacity-20" />
                    <p className="text-[10px] font-bold uppercase tracking-widest">Secure</p>
                  </div>
                ) : (
                  notifications.slice(-4).map((notif, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-3 bg-red-50 border-l-4 border-red-500 rounded flex gap-3 items-start"
                    >
                      <div className="text-red-500 mt-0.5"><Bell size={12} /></div>
                      <span className="text-[10px] font-bold text-red-900 leading-tight uppercase tracking-tight">{notif}</span>
                    </motion.div>
                  ))
                )}
              </div>
            </section>

            <div className="bg-indigo-600 rounded-2xl p-6 text-white border-l-4 border-indigo-400 shadow-lg shadow-indigo-600/20">
              <p className="text-[10px] uppercase font-bold opacity-60 mb-2 tracking-widest">Module Health</p>
              <h4 className="text-2xl font-mono font-bold leading-tight mb-4 tracking-tighter">99.98%</h4>
              <div className="text-[10px] uppercase font-bold opacity-40">System Encrypted</div>
            </div>

            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Network Virality</h3>
                <Zap size={14} className="text-yellow-500" />
              </div>
              <div className="space-y-4">
                {[...posts].sort((a,b) => b.viralityScore - a.viralityScore).slice(0, 4).map((p, idx) => (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                     <div className="flex items-center gap-3">
                        <span className="text-[10px] font-mono font-bold text-slate-300">0{idx+1}</span>
                        <span className="text-xs font-bold text-slate-600 truncate max-w-[80px]">{p.authorId}</span>
                     </div>
                     <span className="text-xs font-mono font-bold text-indigo-600">{p.viralityScore}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

        </div>
      </main>

      {/* Persistence Footbar */}
      <footer className="fixed bottom-0 left-0 w-full bg-white/80 backdrop-blur-md border-t border-slate-200 px-8 py-3 flex justify-between items-center text-[10px] font-mono font-bold text-slate-400 z-50">
         <div className="flex items-center gap-6">
            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> ENGINE ACTIVE</span>
            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-indigo-500"></span> FIRESTORE SYNCED</span>
         </div>
         <div className="tracking-widest uppercase">AES-256 SECURE CONNECTION // V1.0.4-REV-A</div>
      </footer>
    </div>
  );
}

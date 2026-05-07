# Security Specification: CoreGuard API

## Data Invariants
1. A comment cannot exceed depth 20.
2. A post cannot have more than 100 bot replies.
3. Virality scores can only be incremented, never decremented (except by admins).
4. Bots can only reply after a 10-minute cooldown per human author.

## The "Dirty Dozen" Payloads
1. **Large Document ID**: Attempt to create a post with a 1MB string as ID.
2. **Bot Spam**: Attempt to add a bot comment when `botReplyCount` is 100.
3. **Deep Threading**: Attempt to add a comment at `depthLevel: 21`.
4. **Identity Spoofing**: User A attempts to create a post with `authorId: 'User B'`.
5. **Virality Hijack**: User attempts to set `viralityScore: 999999` directly.
6. **Shadow Fields**: Adding `isVerified: true` to a user profile during creation.
7. **Negative Points**: Attempting to increment `viralityScore` by `-100`.
8. **Cooldown Bypass**: Bot replies twice to the same user within 2 minutes.
9. **Orphaned Comment**: Adding a comment to a `postId` that doesn't exist.
10. **Admin Escalation**: User attempts to update their own `role` to 'admin'.
11. **PII Leak**: Authenticated user attempts to read another user's private data.
12. **System Field Injection**: User attempts to modify `botReplyCount` directly without interacting.

## Test Strategy
All payloads above will be blocked by `firestore.rules` validation helpers and transaction logic in `server.ts`.

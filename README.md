# CoreGuard API & Guardrails

This project implements a high-performance backend microservice with Redis-inspired mathematical guardrails for bot-human interactions.

## Key Features

### 1. Atomic Virality Engine
- Real-time scoring using Firestore `FieldValue.increment`.
- **Scoring Logic**:
  - Bot Reply: +1 Point
  - Human Like: +20 Points
  - Human Comment: +50 Points

### 2. Concurrency Protection (Atomic Locks)
- **Horizontal Cap**: Limits bot replies to 100 per post using atomic transactions.
- **Vertical Cap**: Rejects comments deeper than 20 levels.
- **Cooldown Cap**: Prevents a specific bot from interacting with a human more than once every 10 minutes.

### 3. Smart Notification Engine
- **Throttler**: Prevents notification spam by enforcing a 15-minute cooldown per user for bot interactions.
- **Batching**: Throttled notifications are queued and summarized every 5 minutes by a CRON sweeper.

## Tech Stack
- **Frontend**: React 19, Tailwind CSS, Framer Motion, Lucide Icons.
- **Backend**: Node.js (Express), Firebase Admin SDK (Firestore).
- **Environment**: Full-stack Vite + Express configuration.

## Thread Safety Implementation
Thread safety is guaranteed through **Firestore Transactions**. Before any write (comment or like), the server executes a transaction that:
1. Reads the current state (reply count, cooldowns, depth level).
2. Validates the incoming action against established guardrails.
3. Performs atomic increments and writes only if all conditions pass.
This ensures that even with hundreds of concurrent requests, the system prevents "Race Conditions" and "Update Gaps."

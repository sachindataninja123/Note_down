# TaskPulse (`Note_down`)

TaskPulse is a full-stack task management, real-time team collaboration, and topic-based study notes app built on the **MERN + Redis + Socket.IO** stack.

🔗 **Live App:** [note-down-1-8smd.onrender.com](https://note-down-1-8smd.onrender.com/)
📦 **Repository:** [github.com/sachindataninja123/Note_down](https://github.com/sachindataninja123/Note_down)

> Note: hosted on Render's free tier — the backend may take up to a minute to spin up on first load if it's been idle.

## Features

- **Authentication & Account Management** — JWT cookie + refresh-token auth (`tokenVersion` revocation), OTP password reset via Gmail API, Cloudinary profile photos, and full cascade account deletion (`DELETE /api/v1/auth/account`)
- **Personal & Shared Workspaces** — Switch between personal space and team workspaces, invite members by email, manage roles (`admin`/`member`), remove members, and delete workspaces
- **Tasks, Kanban & Calendar** — List, Kanban board (`todo` → `in_progress` → `in_review` → `done`), and Month/Week Calendar views, plus task drawer, subtasks, image attachments (Cloudinary), comments with `@mentions`, and due-soon cron reminders
- **Topic & Subtopic Notes** — Store study/revision topics (e.g. *Internet Fundamentals*) with numbered subtopics underneath, bulk-paste lists, Markdown details + code blocks, and revision tracking
- **Real-Time Collaboration** — Live task, comment, note, workspace, and notification updates via Socket.IO rooms
- **Analytics & Activity Feed** — 7/30/90-day task metrics and cursor-paginated activity timelines
- **Light & Dark Themes** — Switchable White (Light) and Dark mode persisted in `localStorage`

## Tech Stack

**Frontend**
- React 19 + Vite + React Router v7
- Redux Toolkit
- Tailwind CSS v4
- Socket.IO Client, Axios, Lucide Icons, React Hot Toast

**Backend**
- Node.js + Express 5
- MongoDB + Mongoose (with cascade cleanup hooks on user deletion)
- Redis (`ioredis`) for query caching & rate limiting (`express-rate-limit` + `rate-limit-redis`)
- Socket.IO, `node-cron`, Cloudinary, Multer, Gmail API (`googleapis`)

## Project Structure

```text
Note_down/
├── backend/
│   ├── src/
│   │   ├── config/          # Redis & Gmail OAuth clients
│   │   ├── controllers/     # Auth, Tasks, Notes, Workspaces, Analytics, Activity, etc.
│   │   ├── cron/            # Hourly due-soon notification job
│   │   ├── middlewares/     # JWT auth, Multer, Redis rate limiters
│   │   ├── models/          # Mongoose schemas
│   │   ├── routes/          # Express /api/v1/* routers
│   │   ├── scripts/         # Admin CLI scripts (e.g. deleteUser.js)
│   │   ├── socket/          # Socket.IO auth & room handlers
│   │   └── utils/           # Caches, cascade cleanup, email, realtime helpers
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios instance & token refresh interceptor
│   │   ├── app/             # Redux store
│   │   ├── components/      # Dashboard, Kanban, Calendar, Notes, UI & Layout
│   │   ├── features/        # Redux slices & API services
│   │   ├── hooks/           # Analytics & Activity feed hooks
│   │   ├── pages/           # Dashboard, Notes, Analytics, Activity, Profile, Auth
│   │   └── utils/           # Theme, dates, activity text helpers
│   └── package.json
├── docker-compose.yml       # Local Redis 7 dev container
└── README.md
```

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Redis (via `docker compose up -d` or hosted Redis)
- Gmail API OAuth credentials & Cloudinary credentials

### 1. Start Redis
```bash
docker compose up -d
```

### 2. Backend setup
```bash
cd backend
npm install
npm run dev
```

Configure `backend/.env` with your `PORT`, `MONGODB_URI`, `REDIS_URL`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `RESET_TOKEN_SECRET`, `CORS_ORIGIN`, `CLIENT_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GMAIL_USER`, `GMAIL_REFRESH_TOKEN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.

### 3. Frontend setup
```bash
cd frontend
npm install
npm run dev
```

Configure `frontend/.env`:
```env
VITE_BACKEND_URL=http://localhost:5000/api/v1
```

## Admin CLI: Delete User & All Related Data

Because MongoDB does not cascade-delete across collections on raw DB edits, delete users via the app (`Settings → Delete Account`) or run:
```bash
cd backend
node src/scripts/deleteUser.js <user-email-or-id>
```

## License

MIT

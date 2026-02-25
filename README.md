# 💬 ChatWave — Real-Time Chat Application | Task 04

> Prodigy Infotech Full Stack Internship | Task 04

A complete real-time chat application built with **WebSocket (Socket.io)** technology featuring group chat rooms, private messaging, online indicators, typing indicators, and notifications.

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router, Socket.io-client |
| Backend | Node.js, Express.js, Socket.io |
| Database | PostgreSQL |
| Auth | JWT + bcryptjs |
| Real-time | WebSocket via Socket.io |

---

## ✨ Features

- ✅ **Real-Time Messaging** — Instant delivery via WebSockets
- ✅ **Chat Rooms** — Join public group rooms
- ✅ **Private Messaging** — 1-on-1 direct messages
- ✅ **Create Rooms** — Create custom rooms with icons
- ✅ **Online/Offline Indicators** — Live user presence status
- ✅ **Typing Indicators** — See when someone is typing
- ✅ **Chat History** — Messages saved in PostgreSQL
- ✅ **Notifications** — Real-time message notifications
- ✅ **JWT Authentication** — Secure login & register
- ✅ **Dark Theme** — Professional dark UI

---

## 📁 Project Structure

```
chatapp/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── migrate.sql
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   └── chat.controller.js
│   │   ├── middleware/
│   │   │   └── auth.middleware.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   └── chat.routes.js
│   │   ├── socket/
│   │   │   └── socket.handler.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env
│   └── package.json
└── frontend/
    ├── src/
    │   ├── context/
    │   │   ├── AuthContext.jsx
    │   │   └── SocketContext.jsx
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   └── ChatPage.jsx
    │   ├── services/
    │   │   └── api.js
    │   └── App.jsx
    └── package.json
```

---

## ⚙️ Local Setup

### 1. Database
Open pgAdmin → create `chatapp_db` → run `backend/src/config/migrate.sql`

### 2. Backend
```bash
cd backend
npm install
# Edit .env → set DB_PASSWORD
npm run dev
```
> Runs on http://localhost:5000

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
> Runs on http://localhost:5173

---

## 🔐 Demo Accounts (password: chat123)

| Name | Email |
|------|-------|
| Alice Smith | alice@chat.com |
| Bob Jones | bob@chat.com |
| Carol White | carol@chat.com |

---

## 💬 Pre-seeded Rooms

| Room | Description |
|------|-------------|
| 💬 General | General discussion |
| 💻 Tech Talk | Programming discussions |
| 🎲 Random | Casual conversations |
| 📢 Announcements | Important updates |

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register |
| POST | /api/auth/login | Login |

### Chat (JWT required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/chat/rooms | Get all rooms |
| POST | /api/chat/rooms | Create room |
| POST | /api/chat/rooms/:id/join | Join room |
| GET | /api/chat/rooms/:id/messages | Room messages |
| GET | /api/chat/private/:userId | Private messages |
| GET | /api/chat/users | All users |
| GET | /api/chat/notifications | Notifications |

## ⚡ Socket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| send_room_message | Client→Server | Send to room |
| send_private_message | Client→Server | Send private |
| new_room_message | Server→Client | Receive room msg |
| new_private_message | Server→Client | Receive private msg |
| user_typing_room | Client→Server | Typing in room |
| user_typing_private | Client→Server | Typing private |
| user_status | Server→Client | Online/offline update |
| notification | Server→Client | New notification |

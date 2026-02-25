-- Run this in pgAdmin Query Tool on chatapp_db

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  avatar VARCHAR(10) DEFAULT '🧑',
  status VARCHAR(20) DEFAULT 'offline',
  last_seen TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rooms (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(10) DEFAULT '💬',
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_members (
  id SERIAL PRIMARY KEY,
  room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(room_id, user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  content TEXT NOT NULL,
  sender_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
  receiver_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  is_private BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  type VARCHAR(50) DEFAULT 'message',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Seed demo users (password: chat123)
INSERT INTO users (name, email, password, avatar) VALUES
  ('Alice Smith', 'alice@chat.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '👩'),
  ('Bob Jones', 'bob@chat.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '👨'),
  ('Carol White', 'carol@chat.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '👩‍💼')
ON CONFLICT DO NOTHING;

-- Seed rooms
INSERT INTO rooms (name, description, icon, created_by) VALUES
  ('General', 'General discussion for everyone', '💬', 1),
  ('Tech Talk', 'Programming and technology discussions', '💻', 1),
  ('Random', 'Off-topic casual conversations', '🎲', 2),
  ('Announcements', 'Important updates and announcements', '📢', 1)
ON CONFLICT DO NOTHING;

-- Add all users to General room
INSERT INTO room_members (room_id, user_id) VALUES
  (1, 1), (1, 2), (1, 3),
  (2, 1), (2, 2),
  (3, 2), (3, 3),
  (4, 1), (4, 2), (4, 3)
ON CONFLICT DO NOTHING;

-- Seed some messages
INSERT INTO messages (content, sender_id, room_id, is_private) VALUES
  ('Welcome to the General room! 👋', 1, 1, false),
  ('Hey everyone! Great to be here.', 2, 1, false),
  ('Hello! Looking forward to chatting!', 3, 1, false),
  ('Anyone working on interesting projects?', 1, 2, false),
  ('I am building a React app!', 2, 2, false)
ON CONFLICT DO NOTHING;

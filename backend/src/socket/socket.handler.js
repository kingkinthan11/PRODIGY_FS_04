const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const onlineUsers = new Map(); // userId -> socketId

module.exports = (io) => {
  // Auth middleware for socket
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error'));
    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const user = socket.user;
    console.log(`✅ ${user.name} connected`);

    // Track online status
    onlineUsers.set(user.id, socket.id);
    await pool.query("UPDATE users SET status='online', last_seen=NOW() WHERE id=$1", [user.id]);
    io.emit('user_status', { userId: user.id, status: 'online' });

    // Join all user's rooms
    const rooms = await pool.query(
      'SELECT room_id FROM room_members WHERE user_id=$1', [user.id]
    );
    rooms.rows.forEach(r => socket.join(`room_${r.room_id}`));

    // Join private room
    socket.join(`user_${user.id}`);

    // Send online users list
    socket.emit('online_users', Array.from(onlineUsers.keys()));

    // === ROOM MESSAGES ===
    socket.on('send_room_message', async ({ roomId, content }) => {
      if (!content?.trim()) return;
      try {
        const result = await pool.query(
          `INSERT INTO messages (content, sender_id, room_id, is_private)
           VALUES ($1,$2,$3,false) RETURNING *`,
          [content.trim(), user.id, roomId]
        );
        const msg = {
          ...result.rows[0],
          sender_name: user.name,
          sender_avatar: user.avatar,
        };
        io.to(`room_${roomId}`).emit('new_room_message', msg);

        // Notify room members who are online (except sender)
        const members = await pool.query(
          'SELECT user_id FROM room_members WHERE room_id=$1 AND user_id!=$2',
          [roomId, user.id]
        );
        for (const m of members.rows) {
          if (onlineUsers.has(m.user_id)) {
            // Create notification
            await pool.query(
              'INSERT INTO notifications (user_id, message, type) VALUES ($1,$2,$3)',
              [m.user_id, `${user.name} sent a message in room`, 'room_message']
            );
            io.to(`user_${m.user_id}`).emit('notification', {
              message: `${user.name}: ${content.trim().substring(0, 40)}`,
              type: 'room_message',
            });
          }
        }
      } catch (err) {
        console.error(err);
      }
    });

    // === PRIVATE MESSAGES ===
    socket.on('send_private_message', async ({ receiverId, content }) => {
      if (!content?.trim()) return;
      try {
        const result = await pool.query(
          `INSERT INTO messages (content, sender_id, receiver_id, is_private)
           VALUES ($1,$2,$3,true) RETURNING *`,
          [content.trim(), user.id, receiverId]
        );
        const msg = {
          ...result.rows[0],
          sender_name: user.name,
          sender_avatar: user.avatar,
        };
        // Send to receiver and sender
        io.to(`user_${receiverId}`).emit('new_private_message', msg);
        socket.emit('new_private_message', msg);

        // Notification
        await pool.query(
          'INSERT INTO notifications (user_id, message, type) VALUES ($1,$2,$3)',
          [receiverId, `Private message from ${user.name}`, 'private_message']
        );
        io.to(`user_${receiverId}`).emit('notification', {
          message: `💬 ${user.name}: ${content.trim().substring(0, 40)}`,
          type: 'private_message',
          senderId: user.id,
        });
      } catch (err) {
        console.error(err);
      }
    });

    // === TYPING INDICATORS ===
    socket.on('typing_room', ({ roomId, isTyping }) => {
      socket.to(`room_${roomId}`).emit('user_typing_room', {
        userId: user.id,
        name: user.name,
        isTyping,
        roomId,
      });
    });

    socket.on('typing_private', ({ receiverId, isTyping }) => {
      io.to(`user_${receiverId}`).emit('user_typing_private', {
        userId: user.id,
        name: user.name,
        isTyping,
      });
    });

    // === JOIN ROOM ===
    socket.on('join_room', (roomId) => {
      socket.join(`room_${roomId}`);
    });

    // === DISCONNECT ===
    socket.on('disconnect', async () => {
      console.log(`❌ ${user.name} disconnected`);
      onlineUsers.delete(user.id);
      await pool.query("UPDATE users SET status='offline', last_seen=NOW() WHERE id=$1", [user.id]);
      io.emit('user_status', { userId: user.id, status: 'offline' });
    });
  });
};

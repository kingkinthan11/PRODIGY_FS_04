const pool = require('../config/db');

// Rooms
const getRooms = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, 
        (SELECT COUNT(*) FROM room_members WHERE room_id=r.id) AS member_count,
        (SELECT content FROM messages WHERE room_id=r.id ORDER BY created_at DESC LIMIT 1) AS last_message,
        (SELECT created_at FROM messages WHERE room_id=r.id ORDER BY created_at DESC LIMIT 1) AS last_message_at,
        EXISTS(SELECT 1 FROM room_members WHERE room_id=r.id AND user_id=$1) AS is_member
       FROM rooms r ORDER BY r.created_at ASC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const joinRoom = async (req, res) => {
  try {
    await pool.query(
      'INSERT INTO room_members (room_id,user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Joined room.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const createRoom = async (req, res) => {
  const { name, description, icon } = req.body;
  if (!name) return res.status(400).json({ message: 'Room name required.' });
  try {
    const result = await pool.query(
      'INSERT INTO rooms (name,description,icon,created_by) VALUES ($1,$2,$3,$4) RETURNING *',
      [name, description || '', icon || '💬', req.user.id]
    );
    await pool.query('INSERT INTO room_members (room_id,user_id) VALUES ($1,$2)', [result.rows[0].id, req.user.id]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

// Messages
const getRoomMessages = async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const offset = (page - 1) * limit;
  try {
    const result = await pool.query(
      `SELECT m.*, u.name AS sender_name, u.avatar AS sender_avatar
       FROM messages m
       LEFT JOIN users u ON m.sender_id = u.id
       WHERE m.room_id=$1 AND m.is_private=false
       ORDER BY m.created_at DESC LIMIT $2 OFFSET $3`,
      [req.params.id, limit, offset]
    );
    res.json(result.rows.reverse());
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const getPrivateMessages = async (req, res) => {
  const { userId } = req.params;
  try {
    const result = await pool.query(
      `SELECT m.*, u.name AS sender_name, u.avatar AS sender_avatar
       FROM messages m
       LEFT JOIN users u ON m.sender_id = u.id
       WHERE m.is_private=true AND (
         (m.sender_id=$1 AND m.receiver_id=$2) OR
         (m.sender_id=$2 AND m.receiver_id=$1)
       ) ORDER BY m.created_at ASC LIMIT 100`,
      [req.user.id, userId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

// Users
const getUsers = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, avatar, status, last_seen FROM users WHERE id != $1 ORDER BY name',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

// Notifications
const getNotifications = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const markNotificationsRead = async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read=true WHERE user_id=$1', [req.user.id]);
    res.json({ message: 'Marked as read.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { getRooms, joinRoom, createRoom, getRoomMessages, getPrivateMessages, getUsers, getNotifications, markNotificationsRead };

const router = require('express').Router();
const auth = require('../middleware/auth.middleware');
const {
  getRooms, joinRoom, createRoom,
  getRoomMessages, getPrivateMessages,
  getUsers, getNotifications, markNotificationsRead
} = require('../controllers/chat.controller');

router.use(auth);

router.get('/rooms', getRooms);
router.post('/rooms', createRoom);
router.post('/rooms/:id/join', joinRoom);
router.get('/rooms/:id/messages', getRoomMessages);
router.get('/private/:userId', getPrivateMessages);
router.get('/users', getUsers);
router.get('/notifications', getNotifications);
router.put('/notifications/read', markNotificationsRead);

module.exports = router;

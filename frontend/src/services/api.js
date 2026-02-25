import axios from 'axios';

const API = axios.create({ baseURL: 'http://localhost:5000/api' });

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('chat_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const authAPI = {
  login: (data) => API.post('/auth/login', data),
  register: (data) => API.post('/auth/register', data),
};

export const chatAPI = {
  getRooms: () => API.get('/chat/rooms'),
  createRoom: (data) => API.post('/chat/rooms', data),
  joinRoom: (id) => API.post(`/chat/rooms/${id}/join`),
  getRoomMessages: (id) => API.get(`/chat/rooms/${id}/messages`),
  getPrivateMessages: (userId) => API.get(`/chat/private/${userId}`),
  getUsers: () => API.get('/chat/users'),
  getNotifications: () => API.get('/chat/notifications'),
  markNotificationsRead: () => API.put('/chat/notifications/read'),
};

export default API;

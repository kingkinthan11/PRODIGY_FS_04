import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);

  useEffect(() => {
    if (!user) { if (socket) { socket.disconnect(); setSocket(null); } return; }

    const token = localStorage.getItem('chat_token');
    const s = io('http://localhost:5000', {
      auth: { token },
      transports: ['websocket'],
    });

    s.on('connect', () => console.log('🔌 Socket connected'));
    s.on('online_users', (users) => setOnlineUsers(users));
    s.on('user_status', ({ userId, status }) => {
      setOnlineUsers(prev =>
        status === 'online' ? [...new Set([...prev, userId])] : prev.filter(id => id !== userId)
      );
    });

    setSocket(s);
    return () => s.disconnect();
  }, [user]);

  const isOnline = (userId) => onlineUsers.includes(userId);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers, isOnline }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);

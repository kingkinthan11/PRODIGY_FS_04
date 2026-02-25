import React, { useEffect, useState, useRef, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import { chatAPI } from '../services/api'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

const formatTime = (ts) => new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
const formatDate = (ts) => new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export default function ChatPage() {
  const { user, logout } = useAuth()
  const { socket, isOnline } = useSocket()
  const navigate = useNavigate()

  const [rooms, setRooms] = useState([])
  const [users, setUsers] = useState([])
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [showNotifs, setShowNotifs] = useState(false)

  const [activeTab, setActiveTab] = useState('rooms') // 'rooms' | 'users'
  const [activeChat, setActiveChat] = useState(null) // { type: 'room'|'private', data: {...} }
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(null)
  const [showCreateRoom, setShowCreateRoom] = useState(false)
  const [newRoom, setNewRoom] = useState({ name: '', description: '', icon: '💬' })

  const messagesEndRef = useRef(null)
  const typingTimerRef = useRef(null)

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })

  // Load initial data
  useEffect(() => {
    chatAPI.getRooms().then(r => setRooms(r.data)).catch(() => {})
    chatAPI.getUsers().then(r => setUsers(r.data)).catch(() => {})
    chatAPI.getNotifications().then(r => {
      setNotifications(r.data)
      setUnreadCount(r.data.filter(n => !n.is_read).length)
    }).catch(() => {})
  }, [])

  // Load messages when active chat changes
  useEffect(() => {
    if (!activeChat) return
    setMessages([])
    if (activeChat.type === 'room') {
      chatAPI.getRoomMessages(activeChat.data.id).then(r => setMessages(r.data)).catch(() => {})
    } else {
      chatAPI.getPrivateMessages(activeChat.data.id).then(r => setMessages(r.data)).catch(() => {})
    }
  }, [activeChat])

  useEffect(() => { scrollToBottom() }, [messages])

  // Socket listeners
  useEffect(() => {
    if (!socket) return

    socket.on('new_room_message', (msg) => {
      if (activeChat?.type === 'room' && activeChat.data.id === msg.room_id) {
        setMessages(prev => [...prev, msg])
      }
    })

    socket.on('new_private_message', (msg) => {
      const otherId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id
      if (activeChat?.type === 'private' && activeChat.data.id === otherId) {
        setMessages(prev => [...prev, msg])
      }
    })

    socket.on('user_typing_room', ({ name, isTyping, roomId }) => {
      if (activeChat?.type === 'room' && activeChat.data.id === roomId) {
        setTyping(isTyping ? `${name} is typing...` : null)
      }
    })

    socket.on('user_typing_private', ({ name, isTyping, userId }) => {
      if (activeChat?.type === 'private') {
        setTyping(isTyping ? `${name} is typing...` : null)
      }
    })

    socket.on('notification', (notif) => {
      toast(notif.message, { icon: '💬' })
      setUnreadCount(prev => prev + 1)
    })

    return () => {
      socket.off('new_room_message')
      socket.off('new_private_message')
      socket.off('user_typing_room')
      socket.off('user_typing_private')
      socket.off('notification')
    }
  }, [socket, activeChat])

  const sendMessage = () => {
    if (!input.trim() || !socket || !activeChat) return
    if (activeChat.type === 'room') {
      socket.emit('send_room_message', { roomId: activeChat.data.id, content: input })
    } else {
      socket.emit('send_private_message', { receiverId: activeChat.data.id, content: input })
    }
    setInput('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  const handleInputChange = (e) => {
    setInput(e.target.value)
    if (!socket || !activeChat) return
    if (activeChat.type === 'room') {
      socket.emit('typing_room', { roomId: activeChat.data.id, isTyping: true })
    } else {
      socket.emit('typing_private', { receiverId: activeChat.data.id, isTyping: true })
    }
    clearTimeout(typingTimerRef.current)
    typingTimerRef.current = setTimeout(() => {
      if (activeChat.type === 'room') socket.emit('typing_room', { roomId: activeChat.data.id, isTyping: false })
      else socket.emit('typing_private', { receiverId: activeChat.data.id, isTyping: false })
    }, 1500)
  }

  const joinRoom = async (room) => {
    if (!room.is_member) {
      await chatAPI.joinRoom(room.id)
      socket?.emit('join_room', room.id)
      const updated = await chatAPI.getRooms()
      setRooms(updated.data)
    }
    setActiveChat({ type: 'room', data: room })
  }

  const createRoom = async (e) => {
    e.preventDefault()
    try {
      await chatAPI.createRoom(newRoom)
      const updated = await chatAPI.getRooms()
      setRooms(updated.data)
      setShowCreateRoom(false)
      setNewRoom({ name: '', description: '', icon: '💬' })
      toast.success('Room created!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed')
    }
  }

  const handleNotifications = async () => {
    setShowNotifs(!showNotifs)
    if (!showNotifs && unreadCount > 0) {
      await chatAPI.markNotificationsRead()
      setUnreadCount(0)
    }
  }

  const handleLogout = () => { logout(); navigate('/login') }

  const ICONS = ['💬', '🎮', '💻', '🎵', '📚', '🍕', '⚽', '🌍', '🎨', '🚀']

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0f172a' }}>
      {/* SIDEBAR */}
      <div style={{ width: 300, background: '#1e293b', display: 'flex', flexDirection: 'column', borderRight: '1px solid #334155', flexShrink: 0 }}>

        {/* Header */}
        <div style={{ padding: '16px', borderBottom: '1px solid #334155' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 22 }}>💬</span>
              <span style={{ fontWeight: 800, fontSize: 16, color: 'white' }}>ChatWave</span>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {/* Notifications */}
              <div style={{ position: 'relative' }}>
                <button onClick={handleNotifications} style={{
                  background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: '#94a3b8', padding: 4
                }}>🔔</button>
                {unreadCount > 0 && (
                  <span style={{
                    position: 'absolute', top: -2, right: -2, background: '#ef4444',
                    color: 'white', borderRadius: '50%', width: 16, height: 16,
                    fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>{unreadCount}</span>
                )}
              </div>
              <button onClick={handleLogout} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: '#64748b', padding: 4 }}>🚪</button>
            </div>
          </div>

          {/* User info */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: '#0f172a', borderRadius: 8 }}>
            <span style={{ fontSize: 24 }}>{user.avatar}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span className="online-dot" style={{ width: 7, height: 7 }} />
                <span style={{ fontSize: 11, color: '#10b981' }}>Online</span>
              </div>
            </div>
          </div>
        </div>

        {/* Notifications dropdown */}
        {showNotifs && (
          <div style={{ padding: 12, borderBottom: '1px solid #334155', maxHeight: 200, overflowY: 'auto' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 8, textTransform: 'uppercase' }}>Notifications</div>
            {notifications.length === 0 ? (
              <div style={{ color: '#475569', fontSize: 13, textAlign: 'center', padding: 12 }}>No notifications</div>
            ) : notifications.slice(0, 10).map(n => (
              <div key={n.id} style={{ padding: '6px 8px', borderRadius: 6, marginBottom: 4, background: n.is_read ? 'transparent' : '#1e3a5f', fontSize: 12, color: '#94a3b8' }}>
                {n.message}
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid #334155' }}>
          {[{ key: 'rooms', label: '# Rooms' }, { key: 'users', label: '👤 Users' }].map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key)} style={{
              flex: 1, padding: '10px', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
              background: activeTab === t.key ? '#0f172a' : 'transparent',
              color: activeTab === t.key ? '#6366f1' : '#64748b',
              borderBottom: activeTab === t.key ? '2px solid #6366f1' : '2px solid transparent'
            }}>{t.label}</button>
          ))}
        </div>

        {/* List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
          {activeTab === 'rooms' && (
            <>
              <button onClick={() => setShowCreateRoom(true)} className="btn btn-ghost btn-sm"
                style={{ width: '100%', justifyContent: 'center', marginBottom: 8, fontSize: 12 }}>
                + Create Room
              </button>
              {rooms.map(room => (
                <div key={room.id} onClick={() => joinRoom(room)}
                  style={{
                    padding: '10px 12px', borderRadius: 8, cursor: 'pointer', marginBottom: 2,
                    background: activeChat?.type === 'room' && activeChat.data.id === room.id ? '#334155' : 'transparent',
                    transition: 'background 0.15s'
                  }}
                  onMouseEnter={e => { if (!(activeChat?.type === 'room' && activeChat.data.id === room.id)) e.currentTarget.style.background = '#243147' }}
                  onMouseLeave={e => { if (!(activeChat?.type === 'room' && activeChat.data.id === room.id)) e.currentTarget.style.background = 'transparent' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 18 }}>{room.icon}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'white', display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{room.name}</span>
                        {!room.is_member && <span style={{ fontSize: 10, color: '#6366f1', flexShrink: 0 }}>Join</span>}
                      </div>
                      <div style={{ fontSize: 11, color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {room.last_message || room.description || 'No messages yet'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}

          {activeTab === 'users' && users.map(u => (
            <div key={u.id} onClick={() => setActiveChat({ type: 'private', data: u })}
              style={{
                padding: '10px 12px', borderRadius: 8, cursor: 'pointer', marginBottom: 2,
                background: activeChat?.type === 'private' && activeChat.data.id === u.id ? '#334155' : 'transparent',
              }}
              onMouseEnter={e => { if (!(activeChat?.type === 'private' && activeChat.data.id === u.id)) e.currentTarget.style.background = '#243147' }}
              onMouseLeave={e => { if (!(activeChat?.type === 'private' && activeChat.data.id === u.id)) e.currentTarget.style.background = 'transparent' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ position: 'relative' }}>
                  <span style={{ fontSize: 24 }}>{u.avatar}</span>
                  <span style={{
                    position: 'absolute', bottom: 0, right: 0,
                    width: 9, height: 9, borderRadius: '50%',
                    background: isOnline(u.id) ? '#10b981' : '#475569',
                    border: '1.5px solid #1e293b'
                  }} />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'white' }}>{u.name}</div>
                  <div style={{ fontSize: 11, color: isOnline(u.id) ? '#10b981' : '#475569' }}>
                    {isOnline(u.id) ? 'Online' : 'Offline'}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MAIN CHAT AREA */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {!activeChat ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#475569' }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>💬</div>
            <div style={{ fontSize: 20, fontWeight: 600, color: '#64748b', marginBottom: 8 }}>Welcome to ChatWave</div>
            <div style={{ fontSize: 14, color: '#475569' }}>Select a room or user to start chatting</div>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #334155', background: '#1e293b', display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 24 }}>{activeChat.type === 'room' ? activeChat.data.icon : activeChat.data.avatar}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: 'white' }}>{activeChat.data.name}</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  {activeChat.type === 'room'
                    ? `${activeChat.data.member_count || ''} members`
                    : isOnline(activeChat.data.id) ? '🟢 Online' : '⚫ Offline'}
                </div>
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {messages.map((msg, i) => {
                const isMe = msg.sender_id === user.id
                const showAvatar = i === 0 || messages[i - 1]?.sender_id !== msg.sender_id
                return (
                  <div key={msg.id} style={{ display: 'flex', flexDirection: isMe ? 'row-reverse' : 'row', gap: 8, alignItems: 'flex-end', marginBottom: showAvatar ? 8 : 2 }}>
                    {!isMe && showAvatar && (
                      <span style={{ fontSize: 22, flexShrink: 0 }}>{msg.sender_avatar || '🧑'}</span>
                    )}
                    {!isMe && !showAvatar && <div style={{ width: 30, flexShrink: 0 }} />}
                    <div style={{ maxWidth: '65%' }}>
                      {!isMe && showAvatar && (
                        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 3, marginLeft: 4 }}>{msg.sender_name}</div>
                      )}
                      <div style={{
                        padding: '8px 14px', borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        background: isMe ? '#6366f1' : '#1e293b',
                        color: isMe ? 'white' : '#e2e8f0',
                        fontSize: 14, lineHeight: 1.5,
                        border: isMe ? 'none' : '1px solid #334155'
                      }}>
                        {msg.content}
                      </div>
                      <div style={{ fontSize: 10, color: '#475569', marginTop: 3, textAlign: isMe ? 'right' : 'left', paddingLeft: 4, paddingRight: 4 }}>
                        {formatTime(msg.created_at)}
                      </div>
                    </div>
                  </div>
                )
              })}
              {typing && (
                <div style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic', padding: '4px 8px' }}>{typing}</div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div style={{ padding: '14px 20px', borderTop: '1px solid #334155', background: '#1e293b' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                  className="input"
                  placeholder={`Message ${activeChat.type === 'room' ? '#' + activeChat.data.name : activeChat.data.name}...`}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  style={{ flex: 1 }}
                />
                <button className="btn btn-primary" onClick={sendMessage} disabled={!input.trim()} style={{ flexShrink: 0 }}>
                  Send ➤
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Create Room Modal */}
      {showCreateRoom && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#1e293b', borderRadius: 16, padding: 28, width: 380, border: '1px solid #334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'white' }}>Create New Room</h3>
              <button onClick={() => setShowCreateRoom(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>
            <form onSubmit={createRoom}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 6 }}>ROOM NAME</label>
                <input className="input" placeholder="e.g. Gaming" value={newRoom.name}
                  onChange={e => setNewRoom({ ...newRoom, name: e.target.value })} required />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 6 }}>DESCRIPTION</label>
                <input className="input" placeholder="What's this room about?" value={newRoom.description}
                  onChange={e => setNewRoom({ ...newRoom, description: e.target.value })} />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 8 }}>ICON</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {ICONS.map(icon => (
                    <button key={icon} type="button" onClick={() => setNewRoom({ ...newRoom, icon })}
                      style={{
                        width: 36, height: 36, borderRadius: 6, border: newRoom.icon === icon ? '2px solid #6366f1' : '1px solid #334155',
                        background: newRoom.icon === icon ? '#312e81' : '#0f172a', cursor: 'pointer', fontSize: 18
                      }}>{icon}</button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setShowCreateRoom(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Create Room</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

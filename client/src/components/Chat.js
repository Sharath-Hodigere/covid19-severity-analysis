import React, { useState, useEffect } from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import UserList from './UserList';

const Chat = ({ socket, username, onLogout }) => {
  const [messages, setMessages] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Connection status
    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    // Listen for messages
    socket.on('receive_message', (messageData) => {
      setMessages(prev => [...prev, messageData]);
    });

    // Listen for user events
    socket.on('user_joined', (data) => {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        username: 'System',
        message: data.message,
        timestamp: data.timestamp,
        isSystem: true
      }]);
    });

    socket.on('user_left', (data) => {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        username: 'System',
        message: data.message,
        timestamp: data.timestamp,
        isSystem: true
      }]);
    });

    // Listen for active users
    socket.on('active_users', (users) => {
      setActiveUsers(users);
    });

    socket.on('user_list_update', (users) => {
      setActiveUsers(users);
    });

    // Listen for typing events
    socket.on('user_typing', (data) => {
      if (data.isTyping) {
        setTypingUsers(prev => [...prev.filter(user => user !== data.username), data.username]);
      } else {
        setTypingUsers(prev => prev.filter(user => user !== data.username));
      }
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('receive_message');
      socket.off('user_joined');
      socket.off('user_left');
      socket.off('active_users');
      socket.off('user_list_update');
      socket.off('user_typing');
    };
  }, [socket]);

  const sendMessage = (message) => {
    if (message.trim()) {
      socket.emit('send_message', {
        username,
        message: message.trim()
      });
    }
  };

  const handleTyping = (isTyping) => {
    socket.emit('typing', {
      username,
      isTyping
    });
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="header-left">
          <h2>💬 Real-time Chat</h2>
          <span className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
            {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
          </span>
        </div>
        <div className="header-right">
          <span className="username-display">👤 {username}</span>
          <button onClick={onLogout} className="logout-button">
            Logout
          </button>
        </div>
      </div>

      <div className="chat-body">
        <div className="messages-section">
          <MessageList 
            messages={messages} 
            currentUsername={username} 
            typingUsers={typingUsers}
          />
          <MessageInput 
            onSendMessage={sendMessage} 
            onTyping={handleTyping}
            disabled={!isConnected}
          />
        </div>
        
        <div className="users-section">
          <UserList users={activeUsers} currentUsername={username} />
        </div>
      </div>
    </div>
  );
};

export default Chat;
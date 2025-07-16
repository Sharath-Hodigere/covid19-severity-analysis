import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import Chat from './components/Chat';
import './styles/App.css';

const socket = io();

function App() {
  const [username, setUsername] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [inputUsername, setInputUsername] = useState('');

  useEffect(() => {
    return () => {
      socket.disconnect();
    };
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    if (inputUsername.trim()) {
      setUsername(inputUsername.trim());
      setIsLoggedIn(true);
      socket.emit('join', inputUsername.trim());
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUsername('');
    setInputUsername('');
    socket.disconnect();
    socket.connect();
  };

  if (!isLoggedIn) {
    return (
      <div className="app">
        <div className="login-container">
          <div className="login-card">
            <h1>💬 Real-time Chat</h1>
            <form onSubmit={handleLogin}>
              <input
                type="text"
                placeholder="Enter your username"
                value={inputUsername}
                onChange={(e) => setInputUsername(e.target.value)}
                className="username-input"
                maxLength={20}
                required
              />
              <button type="submit" className="login-button">
                Join Chat
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <Chat socket={socket} username={username} onLogout={handleLogout} />
    </div>
  );
}

export default App;
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from the React app build folder
app.use(express.static(path.join(__dirname, '../client/build')));

// Store active users
const activeUsers = new Map();

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Handle user joining
  socket.on('join', (username) => {
    activeUsers.set(socket.id, username);
    socket.broadcast.emit('user_joined', {
      username,
      message: `${username} joined the chat`,
      timestamp: new Date().toISOString()
    });
    
    // Send current active users to the new user
    socket.emit('active_users', Array.from(activeUsers.values()));
    
    // Broadcast updated user list to all clients
    io.emit('user_list_update', Array.from(activeUsers.values()));
  });

  // Handle chat messages
  socket.on('send_message', (data) => {
    const messageData = {
      id: Date.now().toString(),
      username: data.username,
      message: data.message,
      timestamp: new Date().toISOString(),
      socketId: socket.id
    };
    
    // Broadcast message to all clients
    io.emit('receive_message', messageData);
  });

  // Handle user typing
  socket.on('typing', (data) => {
    socket.broadcast.emit('user_typing', {
      username: data.username,
      isTyping: data.isTyping
    });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    const username = activeUsers.get(socket.id);
    if (username) {
      activeUsers.delete(socket.id);
      socket.broadcast.emit('user_left', {
        username,
        message: `${username} left the chat`,
        timestamp: new Date().toISOString()
      });
      
      // Broadcast updated user list to all clients
      io.emit('user_list_update', Array.from(activeUsers.values()));
    }
    console.log('Client disconnected:', socket.id);
  });
});

// API routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running', activeUsers: activeUsers.size });
});

// Serve React app for any other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/build/index.html'));
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
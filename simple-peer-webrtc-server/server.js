const WebSocket = require('ws');
const https = require('https');
const fs = require('fs');
const path = require('path');

/**
 * Simple-peer WebRTC Signaling Server
 * Replaces Socket.IO server with clean WebSocket + simple-peer architecture
 */
class SimplePeerWebRTCServer {
  constructor() {
    this.rooms = new Map(); // roomId -> Set of clients
    this.clients = new Map(); // ws -> { userId, userName, roomId }
    this.port = 8090; // Use port 8090 to avoid conflicts
    this.setupHTTPSServer();
  }

  setupHTTPSServer() {
    let certPath, keyPath;
    
    if (process.env.NODE_ENV === 'production') {
      // Production paths - use Let's Encrypt or custom certificates
      certPath = '/etc/ssl/certs/tether-cert.pem';
      keyPath = '/etc/ssl/private/tether-key.pem';
    } else {
      // Development paths
      certPath = path.join(__dirname, 'certs', 'cert.pem');
      keyPath = path.join(__dirname, 'certs', 'key.pem');
    }

    if (!fs.existsSync(certPath) || !fs.existsSync(keyPath)) {
      console.error('❌ SSL certificates not found!');
      console.error('📁 Certificate path:', certPath);
      console.error('🔑 Key path:', keyPath);
      if (process.env.NODE_ENV === 'production') {
        console.error('Make sure SSL certificates are mounted at /etc/ssl/');
      } else {
        console.error('Copy certificates from webrtc-signaling-server/certs/');
      }
      process.exit(1);
    }

    const serverOptions = {
      cert: fs.readFileSync(certPath),
      key: fs.readFileSync(keyPath)
    };

    // Create HTTPS server
    this.server = https.createServer(serverOptions);
    
    // Create WebSocket server on top of HTTPS
    this.wss = new WebSocket.Server({ 
      server: this.server,
      clientTracking: true
    });

    this.setupWebSocketHandlers();
  }

  setupWebSocketHandlers() {
    this.wss.on('connection', (ws, req) => {
      console.log('🔗 New WebSocket connection from:', req.socket.remoteAddress);
      console.log('🔗 Connection headers:', req.headers.origin);
      
      // Set up ping/pong for connection health
      ws.isAlive = true;
      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(ws, message);
        } catch (error) {
          console.error('❌ Invalid message format:', error);
          this.sendError(ws, 'Invalid message format');
        }
      });

      ws.on('close', () => {
        console.log('👋 WebSocket disconnected');
        this.handleDisconnection(ws);
      });

      ws.on('error', (error) => {
        console.error('❌ WebSocket error:', error);
        this.handleDisconnection(ws);
      });

      // Send welcome message
      this.sendMessage(ws, {
        type: 'connected',
        message: 'Connected to Simple-peer WebRTC server'
      });
    });

    // Health check ping interval
    setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (!ws.isAlive) {
          console.log('💀 Terminating dead connection');
          return ws.terminate();
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);
  }

  handleMessage(ws, message) {
    const { type, roomId, userId, userName, targetUserId, signalData } = message;

    switch (type) {
      case 'join-room':
        this.handleJoinRoom(ws, roomId, userId, userName);
        break;
      
      case 'leave-room':
        this.handleLeaveRoom(ws);
        break;
      
      case 'webrtc-signal':
        this.handleWebRTCSignal(ws, targetUserId, signalData);
        break;
      
      default:
        console.warn('⚠️ Unknown message type:', type);
        this.sendError(ws, `Unknown message type: ${type}`);
    }
  }

  handleJoinRoom(ws, roomId, userId, userName) {
    console.log(`🚪 User ${userName || userId} joining room: ${roomId}`);
    
    // Leave current room if in one
    this.handleLeaveRoom(ws, false);
    
    // Store client info
    this.clients.set(ws, { userId, userName, roomId });
    
    // Add to room
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new Set());
    }
    
    const room = this.rooms.get(roomId);
    console.log(`🔍 [DEBUG] Room ${roomId} has ${room.size} users before adding new user`);
    
    const existingUsers = Array.from(room).map(client => {
      const info = this.clients.get(client);
      console.log(`🔍 [DEBUG] Found existing user:`, info);
      return {
        userId: info.userId,
        userName: info.userName,
        socketId: this.getSocketId(client)
      };
    });
    
    console.log(`🔍 [DEBUG] Sending ${existingUsers.length} existing users to new user ${userName}:`, existingUsers);
    
    room.add(ws);
    
    // Notify new user about existing users
    this.sendMessage(ws, {
      type: 'existing-users',
      users: existingUsers
    });
    
    // Notify existing users about new user
    this.broadcastToRoom(roomId, {
      type: 'user-joined',
      userId,
      userName,
      roomId, // Include room ID so clients know which channel this user joined
      socketId: this.getSocketId(ws)
    }, ws);
    
    console.log(`✅ User ${userName || userId} joined room ${roomId}. Room size: ${room.size}`);
  }

  handleLeaveRoom(ws, notify = true) {
    const clientInfo = this.clients.get(ws);
    if (!clientInfo) return;
    
    const { userId, userName, roomId } = clientInfo;
    console.log(`🚪 User ${userName || userId} leaving room: ${roomId}`);
    
    const room = this.rooms.get(roomId);
    if (room) {
      room.delete(ws);
      
      if (notify) {
        // Notify remaining users
        this.broadcastToRoom(roomId, {
          type: 'user-left',
          userId,
          userName,
          roomId, // Include room ID so clients know which channel this user left
          socketId: this.getSocketId(ws)
        });
      }
      
      // Clean up empty room
      if (room.size === 0) {
        this.rooms.delete(roomId);
        console.log(`🗑️ Deleted empty room: ${roomId}`);
      }
    }
    
    this.clients.delete(ws);
  }

  handleWebRTCSignal(ws, targetUserId, signalData) {
    const targetWs = this.findClientByUserId(targetUserId);
    if (!targetWs) {
      this.sendError(ws, `User ${targetUserId} not found`);
      return;
    }
    
    const senderInfo = this.clients.get(ws);
    if (!senderInfo) {
      this.sendError(ws, 'Sender not found in clients map');
      return;
    }
    
    this.sendMessage(targetWs, {
      type: 'webrtc-signal',
      fromUserId: senderInfo.userId,
      fromUserName: senderInfo.userName,
      signalData
    });
  }

  handleDisconnection(ws) {
    this.handleLeaveRoom(ws);
  }

  // Utility methods
  findClientByUserId(userId) {
    for (const [ws, info] of this.clients) {
      if (info.userId === userId) {
        return ws;
      }
    }
    return null;
  }

  getSocketId(ws) {
    // Create a simple socket ID from the WebSocket object
    return ws._socket?.remoteAddress + ':' + ws._socket?.remotePort || 'unknown';
  }

  broadcastToRoom(roomId, message, excludeWs = null) {
    const room = this.rooms.get(roomId);
    if (!room) return;
    
    room.forEach(ws => {
      if (ws !== excludeWs && ws.readyState === WebSocket.OPEN) {
        this.sendMessage(ws, message);
      }
    });
  }

  sendMessage(ws, message) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  sendError(ws, error) {
    this.sendMessage(ws, {
      type: 'error',
      error
    });
  }

  start() {
    this.server.listen(this.port, '0.0.0.0', () => {
      console.log('🚀 Simple-peer WebRTC Server started successfully!');
      console.log(`📡 Server running on port ${this.port} (HTTPS + WebSocket)`);
      console.log('🌐 Available on:');
      console.log(`   - wss://localhost:${this.port}`);
      console.log(`   - wss://192.168.1.24:${this.port}`);
      console.log('');
      console.log('✅ Ready for simple-peer WebRTC connections');
      console.log('🔐 HTTPS enabled with existing certificates');
      console.log('');
      console.log('🌐 To accept the certificate in browser:');
      console.log(`   1. Visit https://192.168.1.24:${this.port} in your browser`);
      console.log(`   2. Click "Advanced" -> "Proceed to 192.168.1.24 (unsafe)"`);
      console.log(`   3. This will allow WebSocket connections to work`);
    });

    this.server.on('error', (error) => {
      console.error('❌ Server error:', error);
    });
  }

  // Health check endpoint
  getStats() {
    return {
      connectedClients: this.clients.size,
      activeRooms: this.rooms.size,
      roomDetails: Array.from(this.rooms.entries()).map(([roomId, clients]) => ({
        roomId,
        userCount: clients.size
      }))
    };
  }
}

// Start the server
const server = new SimplePeerWebRTCServer();
server.start();

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 Received SIGTERM, shutting down gracefully');
  server.wss.close(() => {
    console.log('✅ WebSocket server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('🛑 Received SIGINT, shutting down gracefully');
  server.wss.close(() => {
    console.log('✅ WebSocket server closed');
    process.exit(0);
  });
});

module.exports = SimplePeerWebRTCServer;

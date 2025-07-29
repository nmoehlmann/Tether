# WebSocket Service Architecture

This directory contains a modular WebSocket implementation that separates concerns for better maintainability and readability.

## Architecture Overview

The WebSocket functionality is split into focused, single-responsibility modules:

### 📁 **File Structure**
```
websocket/
├── WebSocketConnection.js      # Core connection management
├── WebSocketEventManager.js    # Event handling and memory leak prevention
├── UserPresenceManager.js      # User online/offline status
├── ChannelMessagingManager.js  # Channel messaging operations
├── GroupChatManager.js         # Group chat operations
├── DirectMessageManager.js     # Direct messaging operations
├── index.js                    # Clean exports
└── README.md                   # This file
```

### 🔧 **Core Components**

#### **WebSocketConnection**
- Manages SignalR connection lifecycle
- Handles connect/disconnect operations
- Prevents duplicate connections
- Tracks connection state and current user

#### **WebSocketEventManager**
- Sets up and manages all SignalR event listeners
- Prevents memory leaks through proper cleanup
- Handles connection state events (reconnect, close)
- Manages event handler registrations

#### **UserPresenceManager**
- Tracks online/offline user status
- Manages online users set
- Provides utility methods for presence checking

#### **ChannelMessagingManager**
- Channel join/leave operations
- Channel message sending
- Channel-specific functionality

#### **GroupChatManager**
- Group chat join operations
- Group message sending
- Group-specific functionality

#### **DirectMessageManager**
- Direct message thread management
- Direct message sending
- DM-specific functionality

### 🚀 **Benefits of This Architecture**

1. **Separation of Concerns**: Each file has a single, clear responsibility
2. **Memory Leak Prevention**: Centralized event management with proper cleanup
3. **Easier Testing**: Smaller, focused modules are easier to unit test
4. **Better Maintainability**: Changes to one feature don't affect others
5. **Improved Readability**: Much smaller files that are easy to understand
6. **Scalability**: Easy to add new messaging features without bloating existing files

### 💡 **Usage**

The main `WebSocketService.js` orchestrates all these modules and provides a clean API:

```javascript
import { webSocketService } from './services/WebSocketService.js';

// Connection
await webSocketService.connect(userId);

// Channel messaging
await webSocketService.joinChannel(channelId);
await webSocketService.sendChannelMessage(channelId, senderId, content);

// Event handling
webSocketService.setChannelMessageReceivedHandler((message) => {
  // Handle incoming messages
});
```

### 🛡️ **Memory Management**

All modules are designed with memory leak prevention in mind:
- Event listeners are properly cleaned up
- Duplicate connections are prevented
- State is properly reset on disconnect
- No circular references or uncleaned resources

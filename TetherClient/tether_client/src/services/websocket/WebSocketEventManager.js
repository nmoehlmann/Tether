/**
 * Manages all WebSocket event handlers and prevents memory leaks
 */
class WebSocketEventManager {
  constructor() {
    this.eventHandlers = {
      userStatusChanged: [],
      channelMessageReceived: [],
      groupMessageReceived: [],
      directMessageReceived: [],
      connectionStateChanged: [],
      voiceChannelStateChanged: [], // New unified event
      userJoinedVoiceChannel: [], // Legacy
      userLeftVoiceChannel: [], // Legacy
      voiceChannelParticipants: [],
      voiceChannelDeleted: [],
      receiveOffer: [],
      receiveAnswer: [],
      receiveIceCandidate: [],
      receiveWebRTCSignal: [] // Unified WebRTC signaling for simple-peer
    };
  }

  setupEventListeners(connection, onlineUsers) {
    if (!connection) return;

    // Clear any existing listeners first to prevent duplicates
    this.clearConnectionEventListeners(connection);

    // User status changes (online/offline)
    connection.on('UserStatusChanged', (userId, status) => {
      console.log(`User ${userId} is now ${status}`);
      
      if (status === 'online') {
        onlineUsers.add(userId);
      } else {
        onlineUsers.delete(userId);
      }
      
      // Trigger all user status changed handlers
      this.eventHandlers.userStatusChanged.forEach(handler => {
        if (handler) handler(userId, status);
      });
    });

    // Handle UserOnline events from server
    connection.on('UserOnline', (userId) => {
      console.log(`User ${userId} came online`);
      onlineUsers.add(userId);
      
      // Trigger all user status changed handlers with 'online' status
      this.eventHandlers.userStatusChanged.forEach(handler => {
        if (handler) handler(userId, 'online');
      });
    });

    // Handle UserOffline events from server
    connection.on('UserOffline', (userId) => {
      console.log(`User ${userId} went offline`);
      onlineUsers.delete(userId);
      
      // Trigger all user status changed handlers with 'offline' status
      this.eventHandlers.userStatusChanged.forEach(handler => {
        if (handler) handler(userId, 'offline');
      });
    });

    // Channel messages
    connection.on('ReceiveChannelMessage', (message) => {
      console.log('Received channel message:', message);
      this.eventHandlers.channelMessageReceived.forEach(handler => {
        if (handler) handler(message);
      });
    });

    // Group messages
    connection.on('ReceiveGroupMessage', (message) => {
      console.log('Received group message:', message);
      this.eventHandlers.groupMessageReceived.forEach(handler => {
        if (handler) handler(message);
      });
    });

    // Direct messages
    connection.on('ReceiveDirectMessage', (message) => {
      console.log('Received direct message:', message);
      this.eventHandlers.directMessageReceived.forEach(handler => {
        if (handler) handler(message);
      });
    });

    // Connection state events
    connection.onreconnecting(() => {
      console.log('SignalR Reconnecting...');
      this.eventHandlers.connectionStateChanged.forEach(handler => {
        if (handler) handler(false);
      });
    });

    connection.onreconnected(async () => {
      console.log('SignalR Reconnected');
      this.eventHandlers.connectionStateChanged.forEach(handler => {
        if (handler) handler(true);
      });
    });

    connection.onclose(() => {
      console.log('SignalR Connection Closed');
      onlineUsers.clear();
      this.eventHandlers.connectionStateChanged.forEach(handler => {
        if (handler) handler(false);
      });
    });

    // Voice channel events - Updated for new backend
    connection.on('VoiceChannelStateChanged', (data) => {
      console.log('🎯 WebSocketEventManager: VoiceChannelStateChanged received:', data);
      console.log('🎯 Handler count:', this.eventHandlers.voiceChannelStateChanged.length);
      this.eventHandlers.voiceChannelStateChanged.forEach(handler => {
        if (handler) handler(data);
      });
    });

    // Legacy events - keeping for backward compatibility
    connection.on('UserJoinedVoiceChannel', (data) => {
      console.log('🔵 WebSocketEventManager: UserJoinedVoiceChannel received:', data);
      console.log('🔵 Handler count:', this.eventHandlers.userJoinedVoiceChannel.length);
      this.eventHandlers.userJoinedVoiceChannel.forEach(handler => {
        if (handler) handler(data);
      });
    });

    connection.on('UserLeftVoiceChannel', (data) => {
      console.log('User left voice channel:', data);
      this.eventHandlers.userLeftVoiceChannel.forEach(handler => {
        if (handler) handler(data);
      });
    });

    connection.on('VoiceChannelParticipants', (data) => {
      console.log('Voice channel participants update:', data);
      this.eventHandlers.voiceChannelParticipants.forEach(handler => {
        if (handler) handler(data);
      });
    });

    connection.on('VoiceChannelDeleted', (data) => {
      console.log('Voice channel deleted:', data);
      this.eventHandlers.voiceChannelDeleted.forEach(handler => {
        if (handler) handler(data);
      });
    });

    // WebRTC signaling events
    connection.on('ReceiveOffer', (data) => {
      console.log('Received offer:', data);
      this.eventHandlers.receiveOffer.forEach(handler => {
        if (handler) handler(data);
      });
    });

    connection.on('ReceiveAnswer', (data) => {
      console.log('Received answer:', data);
      this.eventHandlers.receiveAnswer.forEach(handler => {
        if (handler) handler(data);
      });
    });

    connection.on('ReceiveIceCandidate', (data) => {
      console.log('Received ICE candidate:', data);
      this.eventHandlers.receiveIceCandidate.forEach(handler => {
        if (handler) handler(data);
      });
    });

    // Unified WebRTC signaling (for simple-peer library)
    connection.on('ReceiveWebRTCSignal', (data) => {
      console.log('Received WebRTC signal:', data);
      this.eventHandlers.receiveWebRTCSignal.forEach(handler => {
        if (handler) handler(data);
      });
    });
  }

  clearConnectionEventListeners(connection) {
    if (!connection) return;
    
    try {
      connection.off('UserStatusChanged');
      connection.off('ReceiveChannelMessage');
      connection.off('ReceiveGroupMessage');
      connection.off('ReceiveDirectMessage');
      connection.off('ReceiveOffer');
      connection.off('ReceiveAnswer');
      connection.off('ReceiveIceCandidate');
      connection.off('ReceiveWebRTCSignal');
    } catch (error) {
      console.warn('Error clearing connection listeners:', error);
    }
  }

  // Event handler setters
  setUserStatusChangedHandler(handler) {
    if (handler) {
      this.eventHandlers.userStatusChanged.push(handler);
    }
  }

  setChannelMessageReceivedHandler(handler) {
    if (handler) {
      this.eventHandlers.channelMessageReceived.push(handler);
    }
  }

  setGroupMessageReceivedHandler(handler) {
    if (handler) {
      this.eventHandlers.groupMessageReceived.push(handler);
    }
  }

  setDirectMessageReceivedHandler(handler) {
    if (handler) {
      this.eventHandlers.directMessageReceived.push(handler);
    }
  }

  setConnectionStateChangedHandler(handler) {
    if (handler) {
      this.eventHandlers.connectionStateChanged.push(handler);
    }
  }

  setVoiceChannelStateChangedHandler(handler) {
    // Replace the entire array with the new handler (or empty array if null)
    this.eventHandlers.voiceChannelStateChanged = handler ? [handler] : [];
    console.log('🔧 VoiceChannelStateChanged handler updated. Handler count:', this.eventHandlers.voiceChannelStateChanged.length);
  }

  setUserJoinedVoiceChannelHandler(handler) {
    // Replace the entire array with the new handler (or empty array if null)
    this.eventHandlers.userJoinedVoiceChannel = handler ? [handler] : [];
    console.log('🔧 UserJoinedVoiceChannel handler updated. Handler count:', this.eventHandlers.userJoinedVoiceChannel.length);
  }

  setUserLeftVoiceChannelHandler(handler) {
    // Replace the entire array with the new handler (or empty array if null)
    this.eventHandlers.userLeftVoiceChannel = handler ? [handler] : [];
    console.log('🔧 UserLeftVoiceChannel handler updated. Handler count:', this.eventHandlers.userLeftVoiceChannel.length);
  }

  setVoiceChannelParticipantsHandler(handler) {
    // Replace the entire array with the new handler (or empty array if null)
    this.eventHandlers.voiceChannelParticipants = handler ? [handler] : [];
    console.log('🔧 VoiceChannelParticipants handler updated. Handler count:', this.eventHandlers.voiceChannelParticipants.length);
  }

  setVoiceChannelDeletedHandler(handler) {
    // Replace the entire array with the new handler (or empty array if null)
    this.eventHandlers.voiceChannelDeleted = handler ? [handler] : [];
    console.log('🔧 VoiceChannelDeleted handler updated. Handler count:', this.eventHandlers.voiceChannelDeleted.length);
  }

  setReceiveOfferHandler(handler) {
    if (handler) {
      this.eventHandlers.receiveOffer.push(handler);
    }
  }

  setReceiveAnswerHandler(handler) {
    if (handler) {
      this.eventHandlers.receiveAnswer.push(handler);
    }
  }

  setReceiveIceCandidateHandler(handler) {
    if (handler) {
      this.eventHandlers.receiveIceCandidate.push(handler);
    }
  }

  setReceiveWebRTCSignalHandler(handler) {
    if (handler) {
      this.eventHandlers.receiveWebRTCSignal.push(handler);
    }
  }

  clearAllEventHandlers() {
    Object.keys(this.eventHandlers).forEach(key => {
      this.eventHandlers[key] = [];
    });
    console.log('Cleared all event handlers');
  }
}

export { WebSocketEventManager };
export default WebSocketEventManager;

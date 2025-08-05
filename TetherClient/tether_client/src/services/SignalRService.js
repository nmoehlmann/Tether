import { WebSocketConnection } from './websocket/WebSocketConnection'
import WebSocketEventManager from './websocket/WebSocketEventManager'
import UserPresenceManager from './websocket/UserPresenceManager'
import ChannelMessagingManager from './websocket/ChannelMessagingManager'
import GroupChatManager from './websocket/GroupChatManager'
import DirectMessageManager from './websocket/DirectMessageManager'
import VoiceChannelManager from './websocket/VoiceChannelManager'

/**
 * SignalR Service - Main service for SignalR connections
 * Orchestrates messaging, presence, channels, and voice channel management via SignalR
 * This is a clean, modular approach that separates concerns
 */
class SignalRService {
  constructor() {
    // Initialize all managers
    this.connection = new WebSocketConnection()
    this.eventManager = new WebSocketEventManager()
    this.presenceManager = new UserPresenceManager()
    this.channelManager = new ChannelMessagingManager()
    this.groupChatManager = new GroupChatManager()
    this.directMessageManager = new DirectMessageManager()
    this.voiceChannelManager = new VoiceChannelManager()
  }

  // Connection methods
  async connect(userId) {
    try {
      const success = await this.connection.connect(userId);
      if (success) {
        // Set up event listeners
        this.eventManager.setupEventListeners(
          this.connection.getConnection(), 
          this.presenceManager.getOnlineUsersSet()
        );
        
        // Set user as online and get initial online users
        try {
          await this.presenceManager.setUserOnline(this.connection.getConnection(), userId);
          await this.presenceManager.getOnlineUsers(this.connection.getConnection());
        } catch (presenceError) {
          console.warn('Error setting up user presence:', presenceError);
          // Don't fail the connection for presence errors
        }
        
        // Notify connection state change
        this.eventManager.eventHandlers.connectionStateChanged.forEach(handler => {
          if (handler) handler(true);
        });
      }
      return success;
    } catch (error) {
      console.error('WebSocket connection failed:', error);
      this.eventManager.eventHandlers.connectionStateChanged.forEach(handler => {
        if (handler) handler(false);
      });
      throw error;
    }
  }

  async disconnect() {
    this.eventManager.clearConnectionEventListeners(this.connection.getConnection());
    await this.connection.disconnect();
    this.presenceManager.clearOnlineUsers();
    
    this.eventManager.eventHandlers.connectionStateChanged.forEach(handler => {
      if (handler) handler(false);
    });
  }

  // Connection state methods
  get isConnected() {
    return this.connection.getConnectionState();
  }

  getConnectionState() {
    return this.connection.getConnectionState();
  }

  // User presence methods
  isUserOnline(userId) {
    try {
      return this.presenceManager.isUserOnline(userId);
    } catch (error) {
      console.warn('Error checking user online status:', error);
      return false;
    }
  }

  getOnlineUsers() {
    try {
      return this.presenceManager.getOnlineUsersList();
    } catch (error) {
      console.warn('Error getting online users list:', error);
      return [];
    }
  }

  // Channel methods
  async joinChannel(channelId) {
    return this.channelManager.joinChannel(this.connection.getConnection(), channelId);
  }

  async leaveChannel(channelId) {
    return this.channelManager.leaveChannel(this.connection.getConnection(), channelId);
  }

  async sendChannelMessage(channelId, senderId, content) {
    return this.channelManager.sendChannelMessage(this.connection.getConnection(), channelId, senderId, content);
  }

  // Group chat methods
  async joinGroupChat(groupChatId) {
    return this.groupChatManager.joinGroupChat(this.connection.getConnection(), groupChatId);
  }

  async sendGroupMessage(groupChatId, senderId, content) {
    return this.groupChatManager.sendGroupMessage(this.connection.getConnection(), groupChatId, senderId, content);
  }

  // Direct message methods
  async joinDirectMessageThread(threadId) {
    return this.directMessageManager.joinDirectMessageThread(this.connection.getConnection(), threadId);
  }

  async sendDirectMessage(threadId, senderId, content) {
    return this.directMessageManager.sendDirectMessage(this.connection.getConnection(), threadId, senderId, content);
  }

  // Voice channel methods - SignalR-based voice channel state management
  async joinVoiceChannel(voiceChannelId, userId) {
    if (this.connection && this.connection.getConnection() && this.connection.getConnectionState()) {
      console.log(`🎤 [SIGNALR] Invoking JoinVoiceChannel: Channel ${voiceChannelId}, User ${userId}`);
      return await this.connection.getConnection().invoke('JoinVoiceChannel', voiceChannelId, userId);
    } else {
      console.error('🚫 [SIGNALR] Cannot join voice channel - not connected');
      throw new Error('SignalR not connected');
    }
  }

  async leaveVoiceChannel(userId) {
    if (this.connection && this.connection.getConnection() && this.connection.getConnectionState()) {
      console.log(`🎤 [SIGNALR] Invoking LeaveVoiceChannel: User ${userId}`);
      return await this.connection.getConnection().invoke('LeaveVoiceChannel', userId);
    } else {
      console.error('🚫 [SIGNALR] Cannot leave voice channel - not connected');
      throw new Error('SignalR not connected');
    }
  }

  async getVoiceChannelUsers(voiceChannelId) {
    return this.voiceChannelManager.getVoiceChannelUsers(voiceChannelId);
  }

  // Server voice channel subscription methods - RE-ENABLED for passive voice channel monitoring
  async joinServerForVoiceUpdates(serverId) {
    if (!this.connection.getConnection()) {
      console.warn('Not connected to SignalR hub');
      return Promise.resolve();
    }
    
    try {
      await this.connection.getConnection().invoke('JoinServerForVoiceUpdates', serverId);
      console.log(`📡 Subscribed to voice updates for server ${serverId}`);
    } catch (error) {
      console.error('Failed to join server for voice updates:', error);
    }
  }

  async leaveServerForVoiceUpdates(serverId) {
    if (!this.connection.getConnection()) {
      console.warn('Not connected to SignalR hub');
      return Promise.resolve();
    }
    
    try {
      await this.connection.getConnection().invoke('LeaveServerForVoiceUpdates', serverId);
      console.log(`� Unsubscribed from voice updates for server ${serverId}`);
    } catch (error) {
      console.error('Failed to leave server for voice updates:', error);
    }
  }

  async getServerVoiceChannelState(serverId) {
    try {
      console.log(`� [SIGNALR] Getting voice channel state for server ${serverId}`);
      const connection = this.connection.getConnection();
      if (!connection || connection.state !== 'Connected') {
        console.warn('⚠️ [SIGNALR] Connection not available for getServerVoiceChannelState');
        return {};
      }
      
      const result = await connection.invoke('GetServerVoiceChannelState', serverId);
      console.log(`📊 [SIGNALR] Voice channel state received for server ${serverId}:`, result);
      return result;
    } catch (error) {
      console.error(`❌ [SIGNALR] Failed to get voice channel state for server ${serverId}:`, error);
      return {};
    }
  }

  async sendOffer(voiceChannelId, fromUserId, toUserId, offer) {
    return this.voiceChannelManager.sendOffer(this.connection.getConnection(), voiceChannelId, fromUserId, toUserId, offer);
  }

  async sendAnswer(voiceChannelId, fromUserId, toUserId, answer) {
    return this.voiceChannelManager.sendAnswer(this.connection.getConnection(), voiceChannelId, fromUserId, toUserId, answer);
  }

  async sendIceCandidate(voiceChannelId, fromUserId, toUserId, candidate) {
    return this.voiceChannelManager.sendIceCandidate(this.connection.getConnection(), voiceChannelId, fromUserId, toUserId, candidate);
  }

  async sendWebRTCSignal(voiceChannelId, fromUserId, toUserId, signalData) {
    return this.voiceChannelManager.sendWebRTCSignal(this.connection.getConnection(), voiceChannelId, fromUserId, toUserId, signalData);
  }

  // Voice channel state methods
  isInVoiceChannel() {
    return this.voiceChannelManager.isInVoiceChannel();
  }

  getCurrentVoiceChannel() {
    return this.voiceChannelManager.getCurrentVoiceChannel();
  }

  getVoiceChannelParticipants() {
    return this.voiceChannelManager.getParticipants();
  }

  // Event handler methods
  setUserStatusChangedHandler(handler) {
    this.eventManager.setUserStatusChangedHandler(handler);
  }

  setChannelMessageReceivedHandler(handler) {
    this.eventManager.setChannelMessageReceivedHandler(handler);
  }

  setGroupMessageReceivedHandler(handler) {
    this.eventManager.setGroupMessageReceivedHandler(handler);
  }

  setDirectMessageReceivedHandler(handler) {
    this.eventManager.setDirectMessageReceivedHandler(handler);
  }

  setConnectionStateChangedHandler(handler) {
    this.eventManager.setConnectionStateChangedHandler(handler);
  }

  setVoiceChannelStateChangedHandler(handler) {
    this.eventManager.setVoiceChannelStateChangedHandler(handler);
  }

  setUserJoinedVoiceChannelHandler(handler) {
    this.eventManager.setUserJoinedVoiceChannelHandler(handler);
  }

  setUserLeftVoiceChannelHandler(handler) {
    this.eventManager.setUserLeftVoiceChannelHandler(handler);
  }

  setVoiceChannelParticipantsHandler(handler) {
    this.eventManager.setVoiceChannelParticipantsHandler(handler);
  }

  setVoiceChannelDeletedHandler(handler) {
    this.eventManager.setVoiceChannelDeletedHandler(handler);
  }

  setReceiveOfferHandler(handler) {
    this.eventManager.setReceiveOfferHandler(handler);
  }

  setReceiveAnswerHandler(handler) {
    this.eventManager.setReceiveAnswerHandler(handler);
  }

  setReceiveIceCandidateHandler(handler) {
    this.eventManager.setReceiveIceCandidateHandler(handler);
  }

  setReceiveWebRTCSignalHandler(handler) {
    this.eventManager.setReceiveWebRTCSignalHandler(handler);
  }

  clearEventHandlers() {
    this.eventManager.clearAllEventHandlers();
  }

  // ============================================
  // SIMPLE EVENT API (Socket.IO-like)
  // ============================================
  
  /**
   * Socket.IO-like event listener registration
   * Much simpler than individual setter methods!
   */
  on(eventName, handler) {
    switch(eventName) {
      case 'UserJoinedVoiceChannel':
        this.setUserJoinedVoiceChannelHandler(handler);
        break;
      case 'UserLeftVoiceChannel':
        this.setUserLeftVoiceChannelHandler(handler);
        break;
      case 'ReceiveOffer':
        this.setReceiveOfferHandler(handler);
        break;
      case 'ReceiveAnswer':
        this.setReceiveAnswerHandler(handler);
        break;
      case 'ReceiveIceCandidate':
        this.setReceiveIceCandidateHandler(handler);
        break;
      case 'WebRTCSignal':
        this.setReceiveWebRTCSignalHandler(handler);
        break;
      case 'ConnectionStateChanged':
        this.setConnectionStateChangedHandler(handler);
        break;
      case 'VoiceChannelStateChanged':
        this.setVoiceChannelStateChangedHandler(handler);
        break;
      case 'VoiceChannelParticipants':
        this.setVoiceChannelParticipantsHandler(handler);
        break;
      case 'VoiceChannelDeleted':
        this.setVoiceChannelDeletedHandler(handler);
        break;
      default:
        console.warn(`Unknown event: ${eventName}`);
    }
  }

  /**
   * Socket.IO-like event listener removal
   */
  off(eventName, handler) {
    // For simplicity, just clear the handler (could be enhanced to store multiple handlers)
    switch(eventName) {
      case 'UserJoinedVoiceChannel':
        this.setUserJoinedVoiceChannelHandler(null);
        break;
      case 'UserLeftVoiceChannel':
        this.setUserLeftVoiceChannelHandler(null);
        break;
      case 'ReceiveOffer':
        this.setReceiveOfferHandler(null);
        break;
      case 'ReceiveAnswer':
        this.setReceiveAnswerHandler(null);
        break;
      case 'ReceiveIceCandidate':
        this.setReceiveIceCandidateHandler(null);
        break;
      case 'WebRTCSignal':
        this.setReceiveWebRTCSignalHandler(null);
        break;
      case 'ConnectionStateChanged':
        this.setConnectionStateChangedHandler(null);
        break;
      case 'VoiceChannelStateChanged':
        this.setVoiceChannelStateChangedHandler(null);
        break;
      case 'VoiceChannelParticipants':
        this.setVoiceChannelParticipantsHandler(null);
        break;
      case 'VoiceChannelDeleted':
        this.setVoiceChannelDeletedHandler(null)
        break
      default:
        console.warn(`Unknown event: ${eventName}`)
    }
  }
}

// Export singleton instance
export const signalRService = new SignalRService()

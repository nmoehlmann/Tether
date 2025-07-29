/**
 * Handles all voice channel operations and WebRTC signaling
 */
class VoiceChannelManager {
  constructor() {
    this.currentVoiceChannel = null;
    this.participants = new Set();
  }

  /**
   * Subscribe to voice channel updates for a server
   */
  async joinServerForVoiceUpdates(connection, serverId) {
    if (!connection) {
      console.warn('Cannot subscribe to voice updates: no connection');
      return false;
    }
    
    // Check if connection is actually connected before attempting to send
    if (connection.state !== 'Connected') {
      console.warn(`Cannot subscribe to voice updates: connection state is ${connection.state}`);
      return false;
    }
    
    try {
      await connection.invoke('JoinServerForVoiceUpdates', serverId);
      console.log(`Subscribed to voice updates for server ${serverId}`);
      return true;
    } catch (error) {
      console.error('Error subscribing to server voice updates:', error);
      // Don't throw on connection state errors during cleanup/reconnection
      if (error.message && error.message.includes('Connected')) {
        console.warn('Ignoring connection state error during voice updates subscription');
        return false;
      }
      throw error;
    }
  }

  /**
   * Unsubscribe from voice channel updates for a server
   */
  async leaveServerForVoiceUpdates(connection, serverId) {
    if (!connection) {
      console.warn('Cannot unsubscribe from voice updates: no connection');
      return false;
    }
    
    // Check if connection is actually connected before attempting to send
    if (connection.state !== 'Connected') {
      console.warn(`Cannot unsubscribe from voice updates: connection state is ${connection.state}`);
      return false;
    }
    
    try {
      await connection.invoke('LeaveServerForVoiceUpdates', serverId);
      console.log(`Unsubscribed from voice updates for server ${serverId}`);
      return true;
    } catch (error) {
      console.error('Error unsubscribing from server voice updates:', error);
      // Don't throw on connection state errors during cleanup/reconnection
      if (error.message && error.message.includes('Connected')) {
        console.warn('Ignoring connection state error during voice updates cleanup');
        return false;
      }
      throw error;
    }
  }

  /**
   * Get current voice channel state for a server
   */
  async getServerVoiceChannelState(connection, serverId) {
    if (!connection) {
      console.warn('Cannot get voice channel state: no connection');
      return null;
    }
    
    // Check if connection is actually connected before attempting to send
    if (connection.state !== 'Connected') {
      console.warn(`Cannot get voice channel state: connection state is ${connection.state}`);
      return null;
    }
    
    try {
      const state = await connection.invoke('GetServerVoiceChannelState', serverId);
      console.log(`Got voice channel state for server ${serverId}:`, state);
      return state;
    } catch (error) {
      console.error('Error getting server voice channel state:', error);
      // Don't throw on connection state errors during cleanup/reconnection
      if (error.message && error.message.includes('Connected')) {
        console.warn('Ignoring connection state error during voice channel state request');
        return null;
      }
      throw error;
    }
  }

  /**
   * Join a voice channel
   */
  async joinVoiceChannel(connection, voiceChannelId, userId) {
    if (!connection) {
      console.warn('Cannot join voice channel: no connection');
      return false;
    }
    
    // Check if connection is actually connected before attempting to send
    if (connection.state !== 'Connected') {
      console.warn(`Cannot join voice channel: connection state is ${connection.state}`);
      return false;
    }
    
    try {
      await connection.invoke('JoinVoiceChannel', voiceChannelId, userId);
      this.currentVoiceChannel = voiceChannelId;
      console.log(`Joined voice channel ${voiceChannelId}`);
      return true;
    } catch (error) {
      console.error('Error joining voice channel:', error);
      // Don't throw on connection state errors during cleanup/reconnection
      if (error.message && error.message.includes('Connected')) {
        console.warn('Ignoring connection state error during voice channel join');
        return false;
      }
      throw error;
    }
  }

  /**
   * Leave current voice channel
   * Backend expects only userId parameter
   */
  async leaveVoiceChannel(connection, userId) {
    if (!connection) {
      console.warn('Cannot leave voice channel: no connection');
      // Still clear local state even if we can't notify server
      this.currentVoiceChannel = null;
      this.participants.clear();
      return false;
    }
    
    // Check if connection is actually connected before attempting to send
    if (connection.state !== 'Connected') {
      console.warn(`Cannot leave voice channel: connection state is ${connection.state}`);
      // Still clear local state even if we can't notify server
      this.currentVoiceChannel = null;
      this.participants.clear();
      return false;
    }
    
    try {
      await connection.invoke('LeaveVoiceChannel', userId);
      this.currentVoiceChannel = null;
      this.participants.clear();
      console.log(`Left voice channel`);
      return true;
    } catch (error) {
      console.error('Error leaving voice channel:', error);
      // Still clear local state even if server notification fails
      this.currentVoiceChannel = null;
      this.participants.clear();
      // Don't throw on connection state errors during cleanup/reconnection
      if (error.message && error.message.includes('Connected')) {
        console.warn('Ignoring connection state error during voice channel leave');
        return false;
      }
      throw error;
    }
  }

  /**
   * Get users currently in a voice channel
   */
  async getVoiceChannelUsers(connection, voiceChannelId) {
    if (!connection) {
      console.warn('Cannot get voice channel users: no connection');
      return [];
    }
    
    // Check if connection is actually connected before attempting to send
    if (connection.state !== 'Connected') {
      console.warn(`Cannot get voice channel users: connection state is ${connection.state}`);
      return [];
    }
    
    try {
      const users = await connection.invoke('GetVoiceChannelUsers', voiceChannelId);
      return users;
    } catch (error) {
      console.error('Error getting voice channel users:', error);
      // Don't throw on connection state errors during cleanup/reconnection
      if (error.message && error.message.includes('Connected')) {
        console.warn('Ignoring connection state error during voice channel users request');
        return [];
      }
      throw error;
    }
  }

  /**
   * Send WebRTC offer to another user
   */
  async sendOffer(connection, voiceChannelId, fromUserId, toUserId, offer) {
    if (!connection) {
      console.warn('Cannot send offer: no connection');
      return false;
    }
    
    // Check if connection is actually connected before attempting to send
    if (connection.state !== 'Connected') {
      console.warn(`Cannot send offer: connection state is ${connection.state}`);
      return false;
    }
    
    try {
      await connection.invoke('SendOffer', voiceChannelId, fromUserId, toUserId, JSON.stringify(offer));
      console.log(`Sent offer to user ${toUserId} in voice channel ${voiceChannelId}`);
      return true;
    } catch (error) {
      console.error('Error sending offer:', error);
      // Don't throw on connection state errors during cleanup/reconnection
      if (error.message && error.message.includes('Connected')) {
        console.warn('Ignoring connection state error during offer send');
        return false;
      }
      throw error;
    }
  }

  /**
   * Send WebRTC answer to another user
   */
  async sendAnswer(connection, voiceChannelId, fromUserId, toUserId, answer) {
    if (!connection) {
      console.warn('Cannot send answer: no connection');
      return false;
    }
    
    // Check if connection is actually connected before attempting to send
    if (connection.state !== 'Connected') {
      console.warn(`Cannot send answer: connection state is ${connection.state}`);
      return false;
    }
    
    try {
      await connection.invoke('SendAnswer', voiceChannelId, fromUserId, toUserId, JSON.stringify(answer));
      console.log(`Sent answer to user ${toUserId} in voice channel ${voiceChannelId}`);
      return true;
    } catch (error) {
      console.error('Error sending answer:', error);
      // Don't throw on connection state errors during cleanup/reconnection
      if (error.message && error.message.includes('Connected')) {
        console.warn('Ignoring connection state error during answer send');
        return false;
      }
      throw error;
    }
  }

  /**
   * Send ICE candidate to another user
   */
  async sendIceCandidate(connection, voiceChannelId, fromUserId, toUserId, candidate) {
    if (!connection) {
      console.warn('Cannot send ICE candidate: no connection');
      return false;
    }
    
    // Check if connection is actually connected before attempting to send
    if (connection.state !== 'Connected') {
      console.warn(`Cannot send ICE candidate: connection state is ${connection.state}`);
      return false;
    }
    
    try {
      await connection.invoke('SendIceCandidate', voiceChannelId, fromUserId, toUserId, JSON.stringify(candidate));
      console.log(`Sent ICE candidate to user ${toUserId} in voice channel ${voiceChannelId}`);
      return true;
    } catch (error) {
      console.error('Error sending ICE candidate:', error);
      // Don't throw on connection state errors during cleanup/reconnection
      if (error.message && error.message.includes('Connected')) {
        console.warn('Ignoring connection state error during ICE candidate send');
        return false;
      }
      throw error;
    }
  }

  /**
   * Add a participant to the current voice channel
   */
  addParticipant(userId) {
    this.participants.add(userId);
  }

  /**
   * Remove a participant from the current voice channel
   */
  removeParticipant(userId) {
    this.participants.delete(userId);
  }

  /**
   * Get current voice channel participants
   */
  getParticipants() {
    return Array.from(this.participants);
  }

  /**
   * Get current voice channel ID
   */
  getCurrentVoiceChannel() {
    return this.currentVoiceChannel;
  }

  /**
   * Check if currently in a voice channel
   */
  isInVoiceChannel() {
    return this.currentVoiceChannel !== null;
  }
}

export { VoiceChannelManager };
export default VoiceChannelManager;

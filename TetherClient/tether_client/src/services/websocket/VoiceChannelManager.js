/**
 * Voice Channel Query Manager
 * Provides methods to query voice state from WebRTC server
 * No longer manages state - just provides API access
 */
class VoiceChannelManager {
  constructor() {
    this.webRTCServerUrl = process.env.REACT_APP_WEBRTC_SERVER_URL || 'https://localhost:8090';
  }

  /**
   * Get voice channel users by querying the WebRTC server directly
   */
  async getVoiceChannelUsers(voiceChannelId) {
    try {
      console.log(`🔍 VoiceChannelManager.getVoiceChannelUsers called with:`, voiceChannelId, typeof voiceChannelId);
      
      // Ensure we have a valid channel ID
      if (!voiceChannelId && voiceChannelId !== 0) {
        console.warn('⚠️ Invalid voiceChannelId provided:', voiceChannelId);
        return [];
      }
      
      // Convert to string to ensure proper URL construction
      const channelIdStr = String(voiceChannelId);
      const url = `${this.webRTCServerUrl}/api/voice/channels/${channelIdStr}`;
      console.log(`🌐 Fetching voice users from:`, url);
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        console.log(`📊 Voice channel ${channelIdStr} data:`, data);
        return data.users || [];
      } else {
        console.warn(`⚠️ Failed to fetch voice channel users: ${response.status} ${response.statusText}`);
        return [];
      }
    } catch (error) {
      console.error('❌ Error fetching voice channel users:', error);
      return [];
    }
  }

  /**
   * Get user voice status by querying the WebRTC server directly
   */
  async getUserVoiceStatus(userId) {
    try {
      const response = await fetch(`${this.webRTCServerUrl}/api/voice/users/${userId}`);
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return { inVoiceChannel: false };
    } catch (error) {
      console.error('Error fetching user voice status:', error);
      return { inVoiceChannel: false };
    }
  }

  /**
   * Get all voice channels and their states
   */
  async getAllVoiceChannels() {
    try {
      const response = await fetch(`${this.webRTCServerUrl}/api/voice/channels`);
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return {};
    } catch (error) {
      console.error('Error fetching all voice channels:', error);
      return {};
    }
  }

  /**
   * Check WebRTC server health
   */
  async checkServerHealth() {
    try {
      const response = await fetch(`${this.webRTCServerUrl}/health`);
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return null;
    } catch (error) {
      console.error('Error checking WebRTC server health:', error);
      return null;
    }
  }
}

export default VoiceChannelManager;

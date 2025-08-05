/**
 * Voice Channel Broadcast Service
 * Bridges WebRTC voice events with SignalR broadcasting
 * Ensures ALL server members see voice channel state changes in real-time
 */
class VoiceChannelBroadcastService {
  constructor(signalRService) {
    this.signalRService = signalRService
    this.isConnected = false
  }

  /**
   * Initialize the service
   */
  async initialize() {
    if (!this.signalRService) {
      console.warn('⚠️ SignalR service not available for voice broadcasting')
      return
    }
    
    this.isConnected = true
    console.log('📡 Voice channel broadcast service initialized')
  }

  /**
   * Broadcast that a user joined a voice channel
   * This notifies ALL server members, not just voice channel participants
   */
  async broadcastUserJoinedVoice(voiceChannelId, userId, serverId) {
    if (!this.isConnected || !this.signalRService) {
      console.warn('⚠️ Cannot broadcast voice join - service not initialized')
      return
    }

    try {
      console.log(`📡 Broadcasting voice join: User ${userId} joined channel ${voiceChannelId} in server ${serverId}`)
      
      // Call SignalR hub method to broadcast to all server members
      await this.signalRService.connection.getConnection().invoke(
        'BroadcastVoiceChannelJoin', 
        voiceChannelId, 
        userId, 
        serverId
      )
      
      console.log('✅ Voice join broadcast successful')
    } catch (error) {
      console.error('❌ Failed to broadcast voice join:', error)
    }
  }

  /**
   * Broadcast that a user left a voice channel
   * This notifies ALL server members, not just voice channel participants
   */
  async broadcastUserLeftVoice(voiceChannelId, userId, serverId) {
    if (!this.isConnected || !this.signalRService) {
      console.warn('⚠️ Cannot broadcast voice leave - service not initialized')
      return
    }

    try {
      console.log(`📡 Broadcasting voice leave: User ${userId} left channel ${voiceChannelId} in server ${serverId}`)
      
      // Call SignalR hub method to broadcast to all server members
      await this.signalRService.connection.getConnection().invoke(
        'BroadcastVoiceChannelLeave', 
        voiceChannelId, 
        userId, 
        serverId
      )
      
      console.log('✅ Voice leave broadcast successful')
    } catch (error) {
      console.error('❌ Failed to broadcast voice leave:', error)
    }
  }

  /**
   * Get the server ID from a voice channel ID
   * This assumes you have access to channel data or can derive it
   */
  async getServerIdForVoiceChannel(voiceChannelId) {
    // For now, we'll need to determine the server ID based on the current context
    // This could be enhanced to query the channel service
    // For the current implementation, we'll need to pass serverId explicitly
    
    console.warn(`⚠️ Need to determine server ID for voice channel ${voiceChannelId}`)
    return null
  }

  /**
   * Cleanup when service is destroyed
   */
  cleanup() {
    this.isConnected = false
    console.log('🧹 Voice channel broadcast service cleaned up')
  }
}

export default VoiceChannelBroadcastService

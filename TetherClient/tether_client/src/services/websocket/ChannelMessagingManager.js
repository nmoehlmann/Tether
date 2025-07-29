/**
 * Handles all channel-related messaging operations
 */
class ChannelMessagingManager {
  async joinChannel(connection, channelId) {
    if (!connection) throw new Error('Not connected to SignalR hub');
    
    try {
      await connection.invoke('JoinChannel', channelId);
      console.log(`Joined channel ${channelId}`);
    } catch (error) {
      console.error('Error joining channel:', error);
      throw error;
    }
  }

  async leaveChannel(connection, channelId) {
    if (!connection) throw new Error('Not connected to SignalR hub');
    
    try {
      await connection.invoke('LeaveChannel', channelId);
      console.log(`Left channel ${channelId}`);
    } catch (error) {
      console.error('Error leaving channel:', error);
      throw error;
    }
  }

  async sendChannelMessage(connection, channelId, senderId, content) {
    if (!connection) throw new Error('Not connected to SignalR hub');
    
    try {
      await connection.invoke('SendChannelMessage', channelId, senderId, content);
    } catch (error) {
      console.error('Error sending channel message:', error);
      throw error;
    }
  }
}

export { ChannelMessagingManager };
export default ChannelMessagingManager;

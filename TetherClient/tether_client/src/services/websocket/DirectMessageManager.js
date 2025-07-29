/**
 * Handles all direct messaging operations
 */
class DirectMessageManager {
  async joinDirectMessageThread(connection, threadId) {
    if (!connection) throw new Error('Not connected to SignalR hub');
    
    try {
      await connection.invoke('JoinDirectMessageThread', threadId);
      console.log(`Joined DM thread ${threadId}`);
    } catch (error) {
      console.error('Error joining DM thread:', error);
      throw error;
    }
  }

  async sendDirectMessage(connection, threadId, senderId, content) {
    if (!connection) throw new Error('Not connected to SignalR hub');
    
    try {
      await connection.invoke('SendDirectMessage', threadId, senderId, content);
    } catch (error) {
      console.error('Error sending direct message:', error);
      throw error;
    }
  }
}

export { DirectMessageManager };
export default DirectMessageManager;

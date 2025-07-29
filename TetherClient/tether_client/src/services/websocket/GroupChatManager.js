/**
 * Handles all group chat messaging operations
 */
class GroupChatManager {
  async joinGroupChat(connection, groupChatId) {
    if (!connection) throw new Error('Not connected to SignalR hub');
    
    try {
      await connection.invoke('JoinGroupChat', groupChatId);
      console.log(`Joined group chat ${groupChatId}`);
    } catch (error) {
      console.error('Error joining group chat:', error);
      throw error;
    }
  }

  async sendGroupMessage(connection, groupChatId, senderId, content) {
    if (!connection) throw new Error('Not connected to SignalR hub');
    
    try {
      await connection.invoke('SendGroupMessage', groupChatId, senderId, content);
    } catch (error) {
      console.error('Error sending group message:', error);
      throw error;
    }
  }
}

export { GroupChatManager };
export default GroupChatManager;

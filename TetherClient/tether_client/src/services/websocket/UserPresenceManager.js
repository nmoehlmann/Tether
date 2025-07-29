/**
 * Manages user online presence and status
 */
class UserPresenceManager {
  constructor() {
    this.onlineUsers = new Set();
  }

  async setUserOnline(connection, userId) {
    if (!connection) throw new Error('Not connected to SignalR hub');
    
    try {
      await connection.invoke('SetUserOnline', userId);
    } catch (error) {
      console.error('Error setting user online:', error);
      throw error;
    }
  }

  async getOnlineUsers(connection) {
    if (!connection) throw new Error('Not connected to SignalR hub');
    
    try {
      const users = await connection.invoke('GetOnlineUsers');
      const userList = users || [];
      this.onlineUsers = new Set(userList);
      return userList;
    } catch (error) {
      console.error('Error getting online users:', error);
      this.onlineUsers = new Set(); // Reset to empty set on error
      return [];
    }
  }

  isUserOnline(userId) {
    return this.onlineUsers.has(userId);
  }

  getOnlineUsersList() {
    return Array.from(this.onlineUsers);
  }

  addOnlineUser(userId) {
    this.onlineUsers.add(userId);
  }

  removeOnlineUser(userId) {
    this.onlineUsers.delete(userId);
  }

  clearOnlineUsers() {
    this.onlineUsers.clear();
  }

  getOnlineUsersSet() {
    return this.onlineUsers;
  }
}

export { UserPresenceManager };
export default UserPresenceManager;

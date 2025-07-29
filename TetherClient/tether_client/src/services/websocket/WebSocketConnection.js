import { HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr';

/**
 * Core WebSocket connection management
 * Handles connection, disconnection, and basic state management
 */
class WebSocketConnection {
  constructor() {
    this.connection = null;
    this.isConnected = false;
    this.currentUserId = null;
    this.isConnecting = false; // Prevent concurrent connection attempts
    this.hubUrl = 'http://localhost:5025/chathub';
  }

  async connect(userId) {
    // Prevent connecting if already connected with the same user
    if (this.isConnected && this.currentUserId === userId) {
      console.log('Already connected for user:', userId);
      return true;
    }

    // Prevent multiple simultaneous connection attempts
    if (this.isConnecting) {
      console.log('Connection already in progress, waiting...');
      // Wait for current connection attempt to complete
      while (this.isConnecting) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      return this.isConnected;
    }

    this.isConnecting = true;

    try {
      // Ensure clean disconnect before reconnecting
      if (this.connection) {
        console.log('Disconnecting existing connection before reconnecting...');
        await this.disconnect();
        // Wait longer to ensure clean disconnect
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Create connection to SignalR hub
      this.connection = new HubConnectionBuilder()
        .withUrl(this.hubUrl)
        .withAutomaticReconnect([0, 2000, 10000, 30000]) // Progressive backoff
        .build();

      // Start connection with timeout
      const startPromise = this.connection.start();
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Connection timeout')), 10000)
      );
      
      await Promise.race([startPromise, timeoutPromise]);
      console.log('SignalR Connected');
      
      this.isConnected = true;
      this.currentUserId = userId;
      
      return true;
    } catch (error) {
      console.error('SignalR Connection Error:', error);
      this.isConnected = false;
      // Clean up on error
      if (this.connection) {
        try {
          await this.connection.stop();
        } catch (stopError) {
          console.warn('Error stopping connection after failure:', stopError);
        }
        this.connection = null;
      }
      throw error;
    } finally {
      this.isConnecting = false;
    }
  }

  async disconnect() {
    if (this.connection) {
      try {
        // Check connection state before attempting to stop
        if (this.connection.state !== 'Disconnected') {
          await this.connection.stop();
        }
        console.log('SignalR Disconnected');
      } catch (error) {
        console.error('Error disconnecting from SignalR:', error);
      } finally {
        // Always reset state regardless of stop() success
        this.connection = null;
        this.isConnected = false;
        this.currentUserId = null;
        this.isConnecting = false;
      }
    }
  }

  getConnection() {
    return this.connection;
  }

  getConnectionState() {
    return this.isConnected;
  }

  getCurrentUserId() {
    return this.currentUserId;
  }
}

export { WebSocketConnection };
export default WebSocketConnection;

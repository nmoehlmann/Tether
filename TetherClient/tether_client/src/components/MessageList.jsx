import React from 'react';
import OnlineIndicator from './OnlineIndicator';
import '../styles/MessageList.css';

/**
 * MessageList Component
 * 
 * Displays a list of messages in a chat-like interface.
 * Handles different message types (direct messages, channel messages, group messages)
 * 
 * Props:
 * - messages: Array of message objects to display
 * - currentUser: Current logged-in user object for message ownership detection
 * - loading: Boolean indicating if messages are being loaded
 * - error: Error message string if loading failed
 * - onDeleteMessage: Function to handle message deletion (optional)
 */
const MessageList = ({ messages = [], currentUser, loading, error, onDeleteMessage, onlineUsers = new Set() }) => {
  
  /**
   * Determines if a message was sent by the current user
   * Used for styling messages differently (right vs left alignment)
   * Works with both DirectMessage and GroupMessage objects
   */
  const isOwnMessage = (message) => {
    return message.senderId === currentUser?.id || message.createdBy === currentUser?.id;
  };

  /**
   * Gets the sender's display name for a message
   * Handles both direct messages and group messages
   */
  const getSenderName = (message) => {
    // For group messages, use the sender information
    if (message.sender) {
      return message.sender.displayName || message.sender.username || 'Unknown User';
    }
    
    // Fallback for direct messages or other types
    return message.senderName || message.createdBy || 'Unknown User';
  };

  /**
   * Formats timestamp for display
   * Today's messages will be shown as just the time (2:30 PM)
   * Older message will display both date and time (Jul 15, 2:30 PM)
   */
  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';

    const messageDate = new Date(timestamp)
    const today = new Date()

    // checks if message sent today
    const isToday = messageDate.toDateString() === today.toDateString()

    if (isToday) {
        // only show time
        return messageDate.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        })
    } else {
        // otherwise show time and date
        return messageDate.toLocaleDateString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="message-list loading">
        <div className="loading-spinner">Loading messages...</div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="message-list error">
        <div className="error-message">{error}</div>
      </div>
    );
  }

  // Empty state
  if (messages.length === 0) {
    return (
      <div className="message-list empty">
        <div className="empty-message">No messages yet. Start the conversation!</div>
      </div>
    );
  }

  // Message list rendering
  return (
    <div className="message-list">
      <div className="messages-container">
        {messages.map((message, index) => (
          <div 
            key={message.id || index}
            className={`message ${isOwnMessage(message) ? 'own-message' : 'other-message'}`}
          >
            <div className="message-wrapper">
              {/* Message sender info (only show for other people's messages) */}
              {!isOwnMessage(message) && (
                <div className="message-sender">
                  <span className="sender-name">{getSenderName(message)}</span>
                  <OnlineIndicator 
                    userId={message.senderId} 
                    onlineUsers={onlineUsers} 
                    showText={false} 
                  />
                </div>
              )}
              
              {/* Message content */}
              <div className="message-content">
                {message.content || 'Empty message'}
              </div>
              
              {/* Message timestamp */}
              <div className="message-timestamp">
                {formatTimestamp(message.sentAt)}
              </div>
            </div>

            {/* Delete button - only show for user's own messages */}
            {isOwnMessage(message) && onDeleteMessage && (
              <button 
                className="delete-message-btn"
                onClick={() => onDeleteMessage(message.id)}
                title="Delete message"
                aria-label="Delete message"
              >
                🗑️
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default MessageList;

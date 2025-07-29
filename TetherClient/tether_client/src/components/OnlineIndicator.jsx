import React from 'react';
import '../styles/OnlineIndicator.css';

const OnlineIndicator = ({ userId, onlineUsers, showText = false }) => {
  const isOnline = onlineUsers?.has ? onlineUsers.has(userId) : onlineUsers?.includes(userId);
  
  return (
    <div className={`online-indicator ${isOnline ? 'online' : 'offline'}`}>
      <div className="status-dot"></div>
      {showText && (
        <span className="status-text">
          {isOnline ? 'Online' : 'Offline'}
        </span>
      )}
    </div>
  );
};

export default OnlineIndicator;

import React from 'react';
import '../styles/ConnectionStatus.css';

/**
 * ConnectionStatus - Focused component for connection state display
 * Single responsibility: Showing connection/loading states
 */
const ConnectionStatus = ({ isConnected, isConnecting }) => {
  if (isConnected) {
    return null; // Don't show anything when connected
  }

  return (
    <div className="connection-status">
      <div className="connect-status">
        <h4>{isConnecting ? 'Connecting to Voice Channel...' : 'Disconnected'}</h4>
        <p>Setting up audio/video connection</p>
        <div className="loading-spinner">⏳</div>
      </div>
    </div>
  );
};

export default ConnectionStatus;

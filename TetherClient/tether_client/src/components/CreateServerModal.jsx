import React, { useState } from 'react';
import '../styles/CreateServerModal.css';
import { serversService } from '../services/ServersService';

const CreateServerModal = ({ isOpen, onClose, currentUser, onServerCreated }) => {
  const [serverName, setServerName] = useState('');
  const [isInviteOnly, setIsInviteOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!serverName.trim()) {
      setError('Server name is required');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const newServer = await serversService.createServer(
        {
          name: serverName.trim(),
          inviteOnly: isInviteOnly
        },
        currentUser.id
      );

      onServerCreated(newServer);
      handleClose();
    } catch (err) {
      console.error('Failed to create server:', err);
      setError('Failed to create server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setServerName('');
    setIsInviteOnly(false);
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="create-server-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create New Server</h2>
          <button className="modal-close-button" onClick={handleClose}>×</button>
        </div>
        
        <form onSubmit={handleSubmit} className="server-form">
          <div className="form-group">
            <label htmlFor="serverName">Server Name</label>
            <input
              type="text"
              id="serverName"
              value={serverName}
              onChange={(e) => setServerName(e.target.value)}
              placeholder="Enter server name"
              maxLength={50}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Invite Only</label>
            <div className="toggle-container">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={isInviteOnly}
                  onChange={(e) => setIsInviteOnly(e.target.checked)}
                  disabled={loading}
                />
                <span className="toggle-pill"></span>
              </label>
              <div className="toggle-description">
                {isInviteOnly 
                  ? "Only invited users can join this server" 
                  : "Anyone can join this server"
                }
              </div>
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="form-actions">
            <button 
              type="button" 
              onClick={handleClose} 
              className="cancel-button"
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="create-button"
              disabled={loading || !serverName.trim()}
            >
              {loading ? 'Creating...' : 'Create Server'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateServerModal;

import React, { useState } from 'react';
import '../styles/CreateGroupChatModal.css';
import { groupChatsService } from '../services/GroupChatsService';

const CreateGroupChatModal = ({ isOpen, onClose, currentUser, onGroupChatCreated }) => {
  const [groupChatName, setGroupChatName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!groupChatName.trim()) {
      setError('Group chat name is required');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const newGroupChat = await groupChatsService.createGroupChat(
        {name: groupChatName.trim()},
        currentUser.id
      );

      onGroupChatCreated(newGroupChat);
      handleClose();
    } catch (err) {
      console.error('Failed to create group chat:', err);
      setError('Failed to create group chat. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setGroupChatName('');
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="create-group-chat-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create New Group Chat</h2>
          <button className="modal-close-button" onClick={handleClose}>×</button>
        </div>
        
        <form onSubmit={handleSubmit} className="group-chat-form">
          <div className="form-group">
            <label htmlFor="groupChatName">Group Chat Name</label>
            <input
              type="text"
              id="groupChatName"
              value={groupChatName}
              onChange={(e) => setGroupChatName(e.target.value)}
              placeholder="Enter group chat name"
              maxLength={50}
              disabled={loading}
            />
            <span className="character-count">{groupChatName.length}/50</span>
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
              disabled={loading || !groupChatName.trim()}
            >
              {loading ? 'Creating...' : 'Create Group Chat'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateGroupChatModal;

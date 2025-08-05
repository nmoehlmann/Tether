import React, { useState } from 'react';
import { HiChatBubbleLeft, HiSpeakerWave } from 'react-icons/hi2';
import '../styles/CreateChannelModal.css';

const CreateChannelModal = ({ isOpen, onClose, onCreateChannel, serverId }) => {
  const [channelName, setChannelName] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [channelType, setChannelType] = useState('text');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!channelName.trim()) {
      alert('Please enter a channel name');
      return;
    }

    if (channelName.length > 100) {
      alert('Channel name must be 100 characters or less');
      return;
    }

    setIsSubmitting(true);
    
    try {
      await onCreateChannel({
        name: channelName.trim(),
        isPrivate: isPrivate,
        type: channelType,
        serverId: serverId
      });
      
      // Reset form and close modal
      setChannelName('');
      setIsPrivate(false);
      setChannelType('text');
      onClose();
    } catch (error) {
      console.error('Failed to create channel:', error);
      alert('Failed to create channel. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setChannelName('');
      setIsPrivate(false);
      setChannelType('text');
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="create-channel-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create Channel</h2>
          <button 
            className="modal-close-button" 
            onClick={handleClose}
            disabled={isSubmitting}
          >
            ×
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="create-channel-form">
          <div className="form-group">
            <label htmlFor="channelName">Channel Name *</label>
            <input
              type="text"
              id="channelName"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              placeholder="Enter channel name"
              maxLength={100}
              disabled={isSubmitting}
              required
            />
            <span className="character-count">{channelName.length}/100</span>
          </div>

          <div className="form-group type-selector">
            <label htmlFor="channelType">Channel Type</label>
            <select
              id="channelType"
              value={channelType}
              onChange={(e) => setChannelType(e.target.value)}
              disabled={isSubmitting}
            >
              <option value="text">Text Channel</option>
              <option value="voice">Voice Channel</option>
            </select>
          </div>

          <div className="form-group">
            <label>Private Channel</label>
            <div className="toggle-container">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  disabled={isSubmitting}
                />
                <span className="toggle-pill"></span>
              </label>
              <div className="toggle-description">
                {isPrivate 
                  ? "Only selected members will be able to view this channel" 
                  : "All server members will be able to view this channel"
                }
              </div>
            </div>
          </div>

          <div className="modal-actions">
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={isSubmitting || !channelName.trim()}
            >
              {isSubmitting ? 'Creating...' : 'Create Channel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateChannelModal;

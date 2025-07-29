import React, { useState, useEffect } from 'react';
import '../styles/GroupChatBrowserModal.css';
import { groupChatsService } from '../services/GroupChatsService';
import ConfirmationDialog from './ConfirmationDialog';

const GroupChatBrowserModal = ({ isOpen, onClose, currentUser, userGroupChats, onRefreshGroupChats }) => {
  const [allGroupChats, setAllGroupChats] = useState([]);
  const [filteredGroupChats, setFilteredGroupChats] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState({});
  const [showLeaveConfirmation, setShowLeaveConfirmation] = useState(false);
  const [groupChatToLeave, setGroupChatToLeave] = useState(null);

  // Fetch all group chats when modal opens
  useEffect(() => {
    const fetchAllGroupChats = async () => {
      if (!isOpen) return;
      
      try {
        setLoading(true);
        setError(null);
        const groupChats = await groupChatsService.getAllGroupChats();
        setAllGroupChats(groupChats || []);
        setFilteredGroupChats(groupChats || []);
      } catch (err) {
        console.error('Failed to fetch group chats:', err);
        setError('Failed to load group chats');
        setAllGroupChats([]);
        setFilteredGroupChats([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAllGroupChats();
  }, [isOpen]);

  // Filter group chats based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredGroupChats(allGroupChats);
    } else {
      const filtered = allGroupChats.filter(groupChat =>
        groupChat.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredGroupChats(filtered);
    }
  }, [searchTerm, allGroupChats]);

  const isUserMember = (groupChatId) => {
    return userGroupChats?.some(groupChat => groupChat.id === groupChatId);
  };

  const handleJoinGroupChat = async (groupChatId) => {
    if (!currentUser?.id) return;

    try {
      setActionLoading(prev => ({ ...prev, [groupChatId]: true }));
      
      // Add user as member of the group chat
      await groupChatsService.joinGroupChat(groupChatId, currentUser.id);
      
      // Refresh the user's group chats list
      await onRefreshGroupChats();
      
    } catch (error) {
      console.error('Failed to join group chat:', error);
      alert('Failed to join group chat. Please try again.');
    } finally {
      setActionLoading(prev => ({ ...prev, [groupChatId]: false }));
    }
  };

  const handleLeaveGroupChat = async (groupChatId) => {
    if (!currentUser?.id) return;

    setGroupChatToLeave(groupChatId);
    setShowLeaveConfirmation(true);
  };

  const confirmLeaveGroupChat = async () => {
    if (!currentUser?.id || !groupChatToLeave) return;

    try {
      setActionLoading(prev => ({ ...prev, [groupChatToLeave]: true }));
      
      // Remove user from the group chat
      await groupChatsService.leaveGroupChat(groupChatToLeave, currentUser.id);
      
      // Refresh the user's group chats list
      await onRefreshGroupChats();
      
    } catch (error) {
      console.error('Failed to leave group chat:', error);
      alert('Failed to leave group chat. Please try again.');
    } finally {
      setActionLoading(prev => ({ ...prev, [groupChatToLeave]: false }));
      setShowLeaveConfirmation(false);
      setGroupChatToLeave(null);
    }
  };

  const cancelLeaveGroupChat = () => {
    setShowLeaveConfirmation(false);
    setGroupChatToLeave(null);
  };

  const handleClose = () => {
    setSearchTerm('');
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content group-chat-browser-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Browse Group Chats</h2>
          <button className="modal-close-button" onClick={handleClose}>×</button>
        </div>
        
        <div className="group-chat-browser-content">
          <div className="search-section">
            <input
              type="text"
              placeholder="Search group chats..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="group-chat-search-input"
            />
          </div>

          {loading ? (
            <div className="loading-message">Loading group chats...</div>
          ) : error ? (
            <div className="error-message">{error}</div>
          ) : (
            <div className="group-chats-grid">
              {filteredGroupChats.length === 0 ? (
                <div className="no-group-chats">
                  {searchTerm ? 'No group chats found matching your search.' : 'No group chats available.'}
                </div>
              ) : (
                filteredGroupChats.map(groupChat => {
                  const isMember = isUserMember(groupChat.id);
                  const isLoading = actionLoading[groupChat.id];
                  
                  return (
                    <div key={groupChat.id} className="group-chat-card">
                      <div className="group-chat-avatar">
                        {groupChat.icon || groupChat.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="group-chat-info">
                        <h3 className="group-chat-name">{groupChat.name}</h3>
                        <p className="group-chat-description">
                          {groupChat.description || 'No description available'}
                        </p>
                      </div>
                      <div className="group-chat-actions">
                        {isMember ? (
                          <button
                            className="leave-group-chat-btn"
                            onClick={() => handleLeaveGroupChat(groupChat.id)}
                            disabled={isLoading}
                          >
                            {isLoading ? 'Leaving...' : 'Leave'}
                          </button>
                        ) : (
                          <button
                            className="join-group-chat-btn"
                            onClick={() => handleJoinGroupChat(groupChat.id)}
                            disabled={isLoading}
                          >
                            {isLoading ? 'Joining...' : 'Join'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
      
      <ConfirmationDialog
        isOpen={showLeaveConfirmation}
        title="Leave Group Chat"
        message="Are you sure you want to leave this group chat? You will need to rejoin to access it again."
        onConfirm={confirmLeaveGroupChat}
        onCancel={cancelLeaveGroupChat}
        confirmText="Leave"
        cancelText="Cancel"
        isDangerous={true}
      />
    </div>
  );
};

export default GroupChatBrowserModal;

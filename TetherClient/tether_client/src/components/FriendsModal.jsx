import React, { useState, useEffect } from 'react';
import { HiCheck, HiXMark, HiMagnifyingGlass, HiArrowPath, HiPaperAirplane, HiInboxArrowDown, HiExclamationTriangle, HiUsers, HiTrash, HiChatBubbleLeft } from 'react-icons/hi2';
import '../styles/FriendsModal.css';
import { friendsService } from '../services/FriendsService';
import ConfirmationDialog from './ConfirmationDialog';
import OnlineIndicator from './OnlineIndicator';
import { directMessageThreadsService } from '../services/DirectMessageThreadsService';
import UserAvatar from './UserAvatar';
import LogoLoadingSpinner from './LogoLoadingSpinner';

const FriendsModal = ({ isOpen, onClose, currentUser, directMessages, setDirectMessages, setSelectedServer, setSelectedChannel, onlineUsers = new Set() }) => {
  // State for friends data
  const [friends, setFriends] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // Track which tab is active
  const [searchResults, setSearchResults] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  
  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    variant: 'danger'
  });

  // Fetch friends when modal opens
  useEffect(() => {
    const fetchFriends = async () => {
      // Only fetch if modal is open and we have a current user
      if (!isOpen || !currentUser?.id) {
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        // Fetch all data in parallel
        const [userFriends, sentFriendRequests, receivedFriendRequests] = await Promise.all([
          friendsService.getFriendsForUser(currentUser.id),
          friendsService.getSentFriendRequestsForUser(currentUser.id),
          friendsService.getReceivedFriendRequestsForUser(currentUser.id)
        ]);
        
        setFriends(userFriends || []);
        setSentRequests(sentFriendRequests || []);
        setReceivedRequests(receivedFriendRequests || []);
      } catch (err) {
        console.error('Failed to fetch friends data:', err);
        setError('Failed to load friends data');
        setFriends([]);
        setSentRequests([]);
        setReceivedRequests([]);
      } finally {
        setLoading(false);
      }
    };

    fetchFriends();
  }, [isOpen, currentUser?.id]); // Dependency on isOpen and currentUser.id

  const handleMessageFriend = async (user) => {
    try {
      // Check if dm already exists
      let dmId = null;
      let dmAlreadyExists = false;

      directMessages.forEach(dm => {
        if (dm.otherParticipant.id === user.id) {
          dmAlreadyExists = true;
          dmId = dm.id;
        }
      });

      // If dm exists, redirect to it
      if (dmAlreadyExists) {
        onClose(); // Close the modal
        setSelectedServer('home');
        setSelectedChannel(`dm-${dmId}`);
        return;
      }

      // If dm doesn't exist, create new one and redirect
      const newThread = await directMessageThreadsService.createThread(currentUser.id, user.id);
      
      if (!newThread || !newThread.id) {
        throw new Error('Failed to create thread - no ID returned');
      }

      const updatedThreads = await directMessageThreadsService.getThreadsForUser(currentUser.id);

      // Update the directMessages state and wait for it to propagate
      setDirectMessages(updatedThreads);
      
      // Close modal first
      onClose();
      
      // Set server to home
      setSelectedServer('home');
      
      // Use setTimeout to ensure state updates have been processed before selecting channel
      // Bandaid fix that I may fix later
      setTimeout(() => {
        setSelectedChannel(`dm-${newThread.id}`);
      }, 100);
      
    } catch (error) {
      console.error('Failed to handle MessageFriend btn in FriendsModal:', error);
      setError('Failed to start conversation. Please try again.');
    } 
  };

  const handleRemoveFriend = async (friendshipId, friend) => {
    try {
      // FIRST: Find the DM to remove BEFORE updating state
      const dmToRemove = directMessages.find(dm => 
        dm.otherParticipant.id === friend.id
      );

      // Optimistically remove from UI first
      setFriends(prevFriends => 
        prevFriends.filter(friendship => 
          (friendship.id || friendship.friendshipId) !== friendshipId
        )
      );

      // Update UI reflecting removed dm
      setDirectMessages(prev => 
        prev.filter(dm => dm.otherParticipant.id !== friend.id)
      );
      
      // Delete dm associated with removed friend (using the found DM)
      if (dmToRemove) {
        await directMessageThreadsService.deleteThread(dmToRemove.id);
      }

      await friendsService.removeFriend(friendshipId);
    } catch (error) {
      console.error('Failed to remove friend:', error);
      setError('Failed to remove friend. Please try again.');
      
      // Optionally refresh the friends list on error
      try {
        const userFriends = await friendsService.getFriendsForUser(currentUser.id);
        setFriends(userFriends || []);
      } catch (refreshError) {
        console.error('Failed to refresh friends list:', refreshError);
      }
    }
  };

  const handleAddFriend = async (user) => {
    try {
      // Check if a friend request already exists (either sent or received)
      const alreadySent = sentRequests.some(request => 
        (request.receiver?.id || request.receiverId) === user.id
      );
      const alreadyReceived = receivedRequests.some(request => 
        (request.sender?.id || request.senderId) === user.id
      );
      const alreadyFriend = friends.some(friendship => {
        const friend = friendship.friend;
        return friend && friend.id === user.id;
      });

      if (alreadySent) {
        setError('Friend request already sent to this user.');
        return;
      }
      if (alreadyReceived) {
        setError('This user has already sent you a friend request. Check your received requests.');
        return;
      }
      if (alreadyFriend) {
        setError('This user is already your friend.');
        return;
      }

      // Optimistically add to sent requests to prevent duplicate clicks
      const optimisticRequest = {
        id: Date.now(), // Temporary ID
        receiver: user,
        receiverId: user.id,
        senderId: currentUser.id
      };
      setSentRequests(prev => [...prev, optimisticRequest]);

      // Send the friend request
      await friendsService.addFriend(currentUser.id, user.id, 'pending');

      // Success - refresh the sent requests to get real data from server
      const updatedSentRequests = await friendsService.getSentFriendRequestsForUser(currentUser.id);
      setSentRequests(updatedSentRequests || []);
      
      setError(null);
      
    } catch (error) {
      console.error('Failed to send friend request:', error);
      setError('Failed to send friend request. Please try again.');
      
      // Revert optimistic update on error
      setSentRequests(prev => prev.filter(request => request.id !== Date.now()));
      
      // Refresh sent requests to ensure consistency
      try {
        const updatedSentRequests = await friendsService.getSentFriendRequestsForUser(currentUser.id);
        setSentRequests(updatedSentRequests || []);
      } catch (refreshError) {
        console.error('Failed to refresh sent requests:', refreshError);
      }
    }
  };

  const handleAcceptRequest = async (requestId, user) => {
    try {
      // optimistically add friend with proper structure
      const optimisticFriendship = {
        id: Date.now(), // Temporary ID
        friendshipId: Date.now(),
        friend: user
      };
      setFriends(prev => [...prev, optimisticFriendship]);

      // optimistically remove from received requests
      setReceivedRequests(prev => prev.filter(request => request.id !== requestId));

      await friendsService.createFriend(currentUser.id, user.id, requestId);

      // Refresh with real data from server
      const updatedFriends = await friendsService.getFriendsForUser(currentUser.id);
      const updatedReceivedRequests = await friendsService.getReceivedFriendRequestsForUser(currentUser.id);

      setFriends(updatedFriends);
      setReceivedRequests(updatedReceivedRequests);
    } catch (error) {
      console.error('Failed to accept friend request:', error);
      setError('Failed to accept friend request. Please try again.');
      
      // Revert optimistic updates on error
      try {
        const [userFriends, receivedFriendRequests] = await Promise.all([
          friendsService.getFriendsForUser(currentUser.id),
          friendsService.getReceivedFriendRequestsForUser(currentUser.id)
        ]);
        setFriends(userFriends || []);
        setReceivedRequests(receivedFriendRequests || []);
      } catch (refreshError) {
        console.error('Failed to refresh data after error:', refreshError);
      }
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      // optimistically remove sent request
      setSentRequests(prev => prev.filter(request => request.id !== requestId));

      await friendsService.removeSentRequest(requestId);

      // Refresh with real data from server
      const updatedSentRequests = await friendsService.getSentFriendRequestsForUser(currentUser.id);
      setSentRequests(updatedSentRequests || []);
    } catch (error) {
      console.error('Failed to cancel friend request:', error);
      setError('Failed to cancel friend request. Please try again.');
      
      // Revert optimistic update on error
      try {
        const updatedSentRequests = await friendsService.getSentFriendRequestsForUser(currentUser.id);
        setSentRequests(updatedSentRequests || []);
      } catch (refreshError) {
        console.error('Failed to refresh sent requests after error:', refreshError);
      }
    }
  };

  const showRemoveFriendConfirmation = (friendshipId, friendName, friend) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Remove Friend',
      message: `Are you sure you want to remove ${friendName} from your friends list? This action cannot be undone.`,
      onConfirm: () => {
        handleRemoveFriend(friendshipId, friend);
        setConfirmDialog(prev => ({ ...prev, isOpen: false }));
      },
      variant: 'danger'
    });
  };

  const closeConfirmDialog = () => {
    setConfirmDialog(prev => ({ ...prev, isOpen: false }));
  };

  // Handle search functionality
  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      setIsSearching(true);
      setError(null);
      
      // Call your search function here - replace with your actual search method
      const results = await friendsService.searchUsers(searchQuery.trim());
      setSearchResults(results || []);
    } catch (err) {
      console.error('Failed to search users:', err);
      setError('Failed to search users. Please try again.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchInputChange = (e) => {
    setSearchQuery(e.target.value);
    // Clear results when input is cleared
    if (!e.target.value.trim()) {
      setSearchResults([]);
    }
  };

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setFriends([]);
      setSentRequests([]);
      setReceivedRequests([]);
      setSearchResults([]);
      setSearchQuery('');
      setError(null);
      setLoading(false);
      setIsSearching(false);
      setActiveTab('all');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const renderFriendsList = () => {
    if (loading) {
      return (
        <div className="loading-state">
          <LogoLoadingSpinner text="Loading friends..." className="minimal" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="error-state">
          <div className="error-icon"><HiExclamationTriangle /></div>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Try Again</button>
        </div>
      );
    }

    if (friends.length === 0) {
      return (
        <div className="empty-state">
          <div className="empty-icon"><HiUsers /></div>
          <h3>No friends yet</h3>
          <p>Add friends to start chatting with them!</p>
        </div>
      );
    }

    return (
      <div className="friends-list-items">
        {friends.map(friendship => {
          // Handle different data structures - friendship might have friend property or be direct friend data
          const friend = friendship.friend;
          const friendshipId = friendship.id;
          
          return (
            <div key={friendshipId} className="friend-item">
              <UserAvatar 
                user={friend} 
                size="medium" 
                showStatus={false} 
              />
              <div className="friend-info">
                <div className="friend-name">
                  {friend.displayName || friend.username || friend.name || 'Unknown User'}
                </div>
                <div className="friend-status">
                  <OnlineIndicator userId={friend.id} onlineUsers={onlineUsers} showText={true} />
                </div>
              </div>
              <div className="friend-actions">
                <button 
                  className="message-button" 
                  title="Send Message"
                  onClick={() => {handleMessageFriend(friendship.friend)}}
                >
                  <HiChatBubbleLeft />
                </button>
                <button 
                  className="remove-button" 
                  title="Remove Friend"
                  onClick={() => showRemoveFriendConfirmation(
                    friendshipId, 
                    friend.displayName || 'Unknown User',
                    friend
                  )}
                >
                  <HiTrash />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderReceivedRequests = () => {
    if (loading) {
      return (
        <div className="loading-state">
          <LogoLoadingSpinner text="Loading received requests..." className="minimal" />
        </div>
      );
    }

    if (receivedRequests.length === 0) {
      return (
        <div className="empty-state">
          <div className="empty-icon"><HiInboxArrowDown /></div>
          <h3>No incoming requests</h3>
          <p>Friend requests you receive will appear here.</p>
        </div>
      );
    }

    return (
      <div className="friends-list-items">
        {receivedRequests.map(request => {
          const sender = request.sender || request;
          
          return (
            <div key={request.id} className="friend-item">
              <UserAvatar 
                user={sender} 
                size="medium" 
                showStatus={false} 
              />
              <div className="friend-info">
                <div className="friend-name">
                  {sender.displayName || sender.username || sender.name || 'Unknown User'}
                </div>
                <div className="friend-status">Wants to be friends</div>
              </div>
              <div className="friend-actions">
                <button 
                  className="accept-button" 
                  title="Accept Request"
                  onClick={() => {handleAcceptRequest(request.id, sender)}}
                >
                  <HiCheck />
                </button>
                <button 
                  className="decline-button" 
                  title="Decline Request"
                  onClick={() => {handleCancelRequest(request.id)}}
                >
                  <HiXMark />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderSentRequests = () => {
    if (loading) {
      return (
        <div className="loading-state">
          <LogoLoadingSpinner text="Loading sent requests..." className="minimal" />
        </div>
      );
    }

    if (sentRequests.length === 0) {
      return (
        <div className="empty-state">
          <div className="empty-icon"><HiPaperAirplane /></div>
          <h3>No outgoing requests</h3>
          <p>Friend requests you send will appear here.</p>
        </div>
      );
    }

    return (
      <div className="friends-list-items">
        {sentRequests.map(request => {
          const receiver = request.receiver || request;
          
          return (
            <div key={request.id} className="friend-item">
              <UserAvatar 
                user={receiver} 
                size="medium" 
                showStatus={false} 
              />
              <div className="friend-info">
                <div className="friend-name">
                  {receiver.displayName || receiver.username || receiver.name || 'Unknown User'}
                </div>
                <div className="friend-status">Request pending</div>
              </div>
              <div className="friend-actions">
                <button 
                  className="cancel-button" 
                  title="Cancel Request"
                  onClick={() => {handleCancelRequest(request.id)}}
                >
                  <HiXMark /> Cancel
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderSearchResults = () => {
    if (isSearching) {
      return (
        <div className="loading-state">
          <LogoLoadingSpinner text="Searching..." className="minimal" />
        </div>
      );
    }

    if (searchResults.length === 0) {
      return (
        <div className="empty-state">
          <div className="empty-icon">�</div>
          <h3>No users found</h3>
          <p>Try searching with a different username</p>
        </div>
      );
    }

    return (
      <div className="friends-list-items">
        {searchResults.map(user => {
          // Simple check: is this user already a friend?
          const isAlreadyFriend = friends.some(friendship => {
            const friend = friendship.friend;
            return friend && friend.id === user.id;
          });

          // Check if we've already sent a request to this user
          const hasPendingRequest = sentRequests.some(request => 
            (request.receiver?.id || request.receiverId) === user.id
          );

          // Check if we have a received request from this user
          const hasReceivedRequest = receivedRequests.some(request => 
            (request.sender?.id || request.senderId) === user.id
          );

          return (
            <div key={user.id} className="friend-item">
              <UserAvatar 
                user={user} 
                size="medium" 
                showStatus={false} 
              />
              <div className="friend-info">
                <div className="friend-name">
                  {user.displayName || user.username || 'Unknown User'}
                </div>
                {/* Show status for better UX */}
                {(hasPendingRequest || hasReceivedRequest) ? (
                  <div className="friend-status">
                    {hasPendingRequest ? 'Request sent' : 'Request received'}
                  </div>
                ) : (
                  <div className="friend-status">
                    <OnlineIndicator userId={user.id} onlineUsers={onlineUsers} showText={true} />
                  </div>
                )}
              </div>
              <div className="friend-actions">
                {isAlreadyFriend ? (
                  <button 
                    className="remove-button" 
                    title="Remove Friend"
                    onClick={() => {
                      // Remove friend functionality handled in All Friends tab
                    }}
                  >
                    Remove Friend
                  </button>
                ) : hasPendingRequest ? (
                  <button 
                    className="cancel-button" 
                    title="Request already sent"
                    disabled
                  >
                    Request Sent
                  </button>
                ) : hasReceivedRequest ? (
                  <button 
                    className="accept-button" 
                    title="Accept their request"
                    onClick={() => {
                      setActiveTab('received');
                    }}
                  >
                    View Request
                  </button>
                ) : (
                  <button 
                    className="add-friend-button" 
                    title="Add Friend"
                    onClick={() => handleAddFriend(user)}
                  >
                    Add Friend
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="friends-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2><HiUsers /> Friends</h2>
          <button className="close-button" onClick={onClose}><HiXMark /></button>
        </div>
        
        <div className="modal-content">
          <div className="friends-tabs">
            <button 
              className={`tab-button ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All Friends ({friends.length})
            </button>
            <button 
              className={`tab-button ${activeTab === 'received' ? 'active' : ''}`}
              onClick={() => setActiveTab('received')}
            >
              Received ({receivedRequests.length})
            </button>
            <button 
              className={`tab-button ${activeTab === 'sent' ? 'active' : ''}`}
              onClick={() => setActiveTab('sent')}
            >
              Sent ({sentRequests.length})
            </button>
            <button 
              className={`tab-button ${activeTab === 'add' ? 'active' : ''}`}
              onClick={() => setActiveTab('add')}
            >
              Add Friend
            </button>
          </div>
          
          <div className="friends-content">
            {activeTab === 'all' && renderFriendsList()}
            {activeTab === 'received' && renderReceivedRequests()}
            {activeTab === 'sent' && renderSentRequests()}
            {activeTab === 'add' && (
              <>
                <form onSubmit={handleSearch} className="add-friend-form">
                  <h3>Add a Friend</h3>
                  <div className="search-input-container">
                    <input 
                      type="text" 
                      placeholder="Enter username..." 
                      className="friend-input"
                      value={searchQuery}
                      onChange={handleSearchInputChange}
                      disabled={isSearching}
                    />
                  </div>
                    <button 
                      type="submit" 
                      className="search-button"
                      disabled={!searchQuery.trim() || isSearching}
                    >
                      {isSearching ? <><HiArrowPath /> Searching...</> : <><HiMagnifyingGlass /> Search</>}
                    </button>
                </form>
                
                {/* Show search results if any */}
                {(searchResults.length > 0 || isSearching || (searchQuery && !isSearching)) && (
                  <div className="search-results-section">
                    <h4>Search Results</h4>
                    {renderSearchResults()}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      
      {/* Confirmation Dialog */}
      <ConfirmationDialog 
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm}
        onCancel={closeConfirmDialog}
        variant={confirmDialog.variant}
      />
    </div>
  );
};

export default FriendsModal;
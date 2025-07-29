import React, { useState, useEffect, forwardRef, useImperativeHandle, useCallback } from 'react';
import '../styles/ChannelSidebar.css';
import { channelsService } from '../services/ChannelsService';
import { directMessageThreadsService } from '../services/DirectMessageThreadsService';
import { groupChatsService } from '../services/GroupChatsService';
import { serverMembersService } from '../services/ServerMembersService';
import { accountService } from '../services/AccountService';
import CreateGroupChatModal from '../components/CreateGroupChatModal';
import CreateChannelModal from '../components/CreateChannelModal';
import GroupChatBrowserModal from '../components/GroupChatBrowserModal';
import ConfirmationDialog from '../components/ConfirmationDialog';
import OnlineIndicator from '../components/OnlineIndicator';

const ChannelSidebar = forwardRef(({ selectedServer, selectedChannel, onChannelSelect, onServerSelect, currentUser, servers, onRefreshServers, onlineUsers = new Set(), onVoiceChannelClick, webSocket }, ref) => {
  const [channels, setChannels] = useState([]);
  const [directMessages, setDirectMessages] = useState([]);
  const [groupChats, setGroupChats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isCreateGroupChatModalOpen, setIsCreateGroupChatModalOpen] = useState(false);
  const [isCreateChannelModalOpen, setIsCreateChannelModalOpen] = useState(false);
  const [isGroupChatBrowserModalOpen, setIsGroupChatBrowserModalOpen] = useState(false);
  
  // Voice channel participants state - Map of channelId -> Set of userIds
  const [voiceChannelParticipants, setVoiceChannelParticipants] = useState(new Map());
  
  // User cache for participant display - Map of userId -> User object
  const [userCache, setUserCache] = useState(new Map());

  // Helper function to fetch and cache user data
  const fetchUserData = useCallback(async (userIds) => {
    if (!userIds || userIds.length === 0) return;
    
    console.log('fetchUserData called with:', userIds);
    
    // Check which users we need to fetch
    let uncachedUserIds = [];
    setUserCache(prev => {
      uncachedUserIds = userIds.filter(userId => !prev.has(userId));
      console.log('Users already cached:', userIds.filter(userId => prev.has(userId)));
      console.log('Users need to fetch:', uncachedUserIds);
      return prev; // Don't change the cache yet
    });
    
    if (uncachedUserIds.length === 0) {
      console.log('All users already cached, skipping fetch');
      return;
    }
    
    try {
      console.log('Fetching user data for:', uncachedUserIds);
      const users = await accountService.getUsersByIds(uncachedUserIds);
      console.log('Received users from service:', users);
      setUserCache(prev => {
        const newCache = new Map(prev);
        users.forEach(user => {
          console.log('Caching user:', user);
          newCache.set(user.id, user);
        });
        console.log('Updated user cache, now has:', newCache.size, 'users');
        return newCache;
      });
    } catch (error) {
      console.error('Failed to fetch user data:', error);
    }
  }, []); // No dependencies to prevent recreation

  // Optimistic update for current user leaving a voice channel
  const handleCurrentUserLeftVoiceChannel = async (userId) => {
    console.log('Optimistic update: User leaving voice channel', { userId });
    setVoiceChannelParticipants(prev => {
      const newMap = new Map(prev);
      
      // Remove user from all voice channels
      for (const [channelId, channelParticipants] of newMap.entries()) {
        if (channelParticipants.has(userId)) {
          console.log(`Removing user ${userId} from voice channel ${channelId}`);
          channelParticipants.delete(userId);
          if (channelParticipants.size === 0) {
            newMap.delete(channelId);
          }
        }
      }
      
      return newMap;
    });
  };

  // Optimistic update for current user joining a voice channel
  const handleCurrentUserJoinedVoiceChannel = async (voiceChannelId, userId) => {
    console.log('Optimistic update: User joining voice channel', { voiceChannelId, userId });
    setVoiceChannelParticipants(prev => {
      const newMap = new Map(prev);
      
      // Remove user from any other voice channels (auto-leave)
      for (const [channelId, channelParticipants] of newMap.entries()) {
        if (channelId !== voiceChannelId && channelParticipants.has(userId)) {
          console.log(`Removing user ${userId} from previous voice channel ${channelId}`);
          channelParticipants.delete(userId);
          if (channelParticipants.size === 0) {
            newMap.delete(channelId);
          }
        }
      }
      
      // Add user to new voice channel
      const participants = newMap.get(voiceChannelId) || new Set();
      participants.add(userId);
      newMap.set(voiceChannelId, participants);
      console.log(`Added user ${userId} to voice channel ${voiceChannelId}. Total participants:`, participants.size);
      
      return newMap;
    });
    
    // Ensure current user is in cache
    await fetchUserData([userId]);
  };

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    variant: 'danger'
  });
  
  // Get server name
  // Expose functions to parent component via ref
  useImperativeHandle(ref, () => ({
    handleCurrentUserJoinedVoiceChannel,
    handleCurrentUserLeftVoiceChannel
  }));

  const getServerName = () => {
    if (selectedServer === 'home') return 'Home';
    const server = servers?.find(s => s.id === selectedServer);
    return server?.name || 'Select a Server';
  };

  // Fetch channels when server changes
  useEffect(() => {
    const fetchChannels = async () => {
      if (!selectedServer || selectedServer === 'home') return;
      
      try {
        setLoading(true);
        setError(null);
        const serverChannels = await channelsService.getChannelsForServer(selectedServer);
        setChannels(serverChannels || []);
        
        // Fetch initial voice channel participants for all voice channels
        if (webSocket && serverChannels) {
          const voiceChannels = serverChannels.filter(channel => channel.type === 'voice');
          const participantPromises = voiceChannels.map(async (channel) => {
            try {
              const participants = await webSocket.getVoiceChannelUsers(channel.id);
              return { channelId: channel.id, participants: participants || [] };
            } catch (error) {
              console.warn(`Failed to get participants for voice channel ${channel.id}:`, error);
              return { channelId: channel.id, participants: [] };
            }
          });
          
          const participantResults = await Promise.allSettled(participantPromises);
          
          setVoiceChannelParticipants(prev => {
            const newMap = new Map(prev);
            const allParticipants = [];
            
            participantResults.forEach((result) => {
              if (result.status === 'fulfilled') {
                const { channelId, participants } = result.value;
                if (participants.length > 0) {
                  newMap.set(channelId, new Set(participants));
                  allParticipants.push(...participants);
                }
              }
            });
            
            // Fetch user data for all participants
            if (allParticipants.length > 0) {
              fetchUserData(allParticipants);
            }
            
            return newMap;
          });
        }
      } catch (err) {
        console.error('Failed to fetch channels:', err);
        setError('Failed to load channels');
        setChannels([]);
      } finally {
        setLoading(false);
      }
    };

    fetchChannels();
  }, [selectedServer, webSocket]);

  // Manage server voice channel subscriptions
  useEffect(() => {
    if (!webSocket || !selectedServer || selectedServer === 'home') return;

    // Subscribe to voice channel updates for this server
    const subscribeToServer = async () => {
      try {
        console.log('🚀 Subscribing to voice channel updates for server:', selectedServer);
        console.log('🚀 WebSocket connection state:', webSocket.isConnected);
        
        const success = await webSocket.joinServerForVoiceUpdates(selectedServer);
        console.log('🚀 Subscription result:', success);
        
        if (success) {
          // Also get the current voice channel state for this server
          console.log('🚀 Fetching current voice channel state for server:', selectedServer);
          const currentState = await webSocket.getServerVoiceChannelState(selectedServer);
          console.log('🚀 Current voice channel state received:', currentState);
          
          if (currentState && currentState.voiceChannels) {
            // Update our state with the current voice channel participants
            setVoiceChannelParticipants(prev => {
              const newMap = new Map(prev);
              
              currentState.voiceChannels.forEach(channelState => {
                // Handle backend property naming (JSON serialization converts to camelCase)
                const channelId = channelState.voiceChannelId || channelState.VoiceChannelId || channelState.channelId;
                const participants = channelState.usersInChannel || channelState.UsersInChannel || channelState.participants;
                
                if (participants && participants.length > 0) {
                  const participantIds = participants.map(p => p.userId || p.id || p);
                  newMap.set(channelId, new Set(participantIds));
                  
                  // Fetch user data for participants
                  fetchUserData(participantIds);
                  console.log(`🚀 Loaded voice channel ${channelId} with ${participantIds.length} participants:`, participantIds);
                }
              });
              
              console.log('🚀 Initial voice channel participants state:', Object.fromEntries(newMap));
              return newMap;
            });
          }
        } else {
          console.log('🚀 Skipped voice channel subscription due to connection state');
        }
      } catch (error) {
        console.error('🚀 Failed to subscribe to server voice updates:', error);
      }
    };

    subscribeToServer();

    // Cleanup: unsubscribe when server changes or component unmounts
    return () => {
      if (webSocket && selectedServer && selectedServer !== 'home') {
        console.log('Unsubscribing from voice channel updates for server:', selectedServer);
        webSocket.leaveServerForVoiceUpdates(selectedServer).catch(error => {
          // Gracefully handle connection state errors during cleanup
          if (error && error.message && (error.message.includes('Connected') || error.message.includes('connection'))) {
            console.log('Skipped voice channel unsubscription due to connection state');
          } else {
            console.error('Failed to unsubscribe from server voice updates:', error);
          }
        });
      }
    };
  }, [selectedServer, webSocket]); // Removed fetchUserData from dependencies

  // Fetch direct messages and group chats when home is selected
  useEffect(() => {
    const fetchHomeData = async () => {
      if (selectedServer !== 'home' || !currentUser?.id) return;
      
      try {
        setLoading(true);
        setError(null);
        
        const [dmThreads, groupChatsData] = await Promise.all([
          directMessageThreadsService.getThreadsForUser(currentUser.id),
          groupChatsService.getGroupChatsForUser(currentUser.id)
        ]);
        
        setDirectMessages(dmThreads || []);
        setGroupChats(groupChatsData || []);
      } catch (err) {
        console.error('Failed to fetch home data:', err);
        setError('Failed to load messages');
        setDirectMessages([]);
        setGroupChats([]);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, [selectedServer, currentUser]);

  // Set up voice channel event listeners
  useEffect(() => {
    if (!webSocket) return;

    // Remove individual join/leave handlers - we'll rely on VoiceChannelStateChanged for UI updates
    // The UserJoinedVoiceChannel event is only sent to users IN the voice channel (for WebRTC)
    // The VoiceChannelStateChanged event is sent to ALL server members (for UI updates)
    
    const handleVoiceChannelParticipants = async (data) => {
      console.log('Voice channel participants update:', data);
      if (data.VoiceChannelId && data.Participants) {
        setVoiceChannelParticipants(prev => {
          const newMap = new Map(prev);
          newMap.set(data.VoiceChannelId, new Set(data.Participants));
          return newMap;
        });
        
        // Fetch user data for all participants
        await fetchUserData(data.Participants);
      }
    };

    const handleVoiceChannelDeleted = (data) => {
      console.log('Voice channel deleted:', data);
      if (data.VoiceChannelId) {
        setVoiceChannelParticipants(prev => {
          const newMap = new Map(prev);
          newMap.delete(data.VoiceChannelId);
          return newMap;
        });
      }
    };

    // Handler for the new unified VoiceChannelStateChanged event
    const handleVoiceChannelStateChanged = async (data) => {
      console.log('🟢 ChannelSidebar: VoiceChannelStateChanged handler called - Raw data:', data);
      console.log('🟢 ChannelSidebar: Event data structure:', {
        channelId: data.channelId,
        VoiceChannelId: data.VoiceChannelId,
        voiceChannelId: data.voiceChannelId,  // Backend sends lowercase
        participants: data.participants,
        UsersInChannel: data.UsersInChannel,
        usersInChannel: data.usersInChannel,  // Backend sends lowercase
        UserDetails: data.UserDetails,
        userDetails: data.userDetails,        // Backend sends lowercase
        dataType: typeof data,
        dataKeys: Object.keys(data)
      });
      
      // Handle both possible field names (backend sends uppercase, but JSON serialization converts to camelCase)
      const channelId = data.voiceChannelId || data.VoiceChannelId || data.channelId;
      const participants = data.usersInChannel || data.UsersInChannel || data.participants;
      const userDetails = data.userDetails || data.UserDetails;
      
      console.log('🟢 ChannelSidebar: Extracted values:', { channelId, participants, userDetails });
      
      if (channelId && participants !== undefined) {
        setVoiceChannelParticipants(prev => {
          console.log('🟢 Current participants before update:', Object.fromEntries(prev));
          const newMap = new Map(prev);
          
          if (participants.length === 0) {
            // No participants, remove the channel from our map
            console.log(`🟢 Removing voice channel ${channelId} - no participants`);
            newMap.delete(channelId);
          } else {
            // Update with new participant list
            let participantIds;
            if (Array.isArray(participants) && typeof participants[0] === 'object') {
              // participants is array of objects with userId/id
              participantIds = participants.map(p => p.userId || p.id || p.Id);
            } else {
              // participants is array of user IDs
              participantIds = participants;
            }
            
            newMap.set(channelId, new Set(participantIds));
            console.log(`🟢 Updated voice channel ${channelId} with ${participantIds.length} participants:`, participantIds);
          }
          
          console.log('🟢 Updated participants map:', Object.fromEntries(newMap));
          return newMap;
        });
        
        // Cache user details if provided
        if (userDetails && Array.isArray(userDetails)) {
          console.log('🟢 Caching user details from backend:', userDetails);
          setUserCache(prev => {
            const newCache = new Map(prev);
            userDetails.forEach(userDetail => {
              const user = {
                id: userDetail.Id,
                displayName: userDetail.Name,
                username: userDetail.Username
              };
              newCache.set(userDetail.Id, user);
              console.log('🟢 Cached user from details:', user);
            });
            return newCache;
          });
        } else if (participants.length > 0) {
          // Fetch user data if not provided
          let participantIds;
          if (Array.isArray(participants) && typeof participants[0] === 'object') {
            participantIds = participants.map(p => p.userId || p.id || p.Id);
          } else {
            participantIds = participants;
          }
          console.log('🟢 Fetching user data for participants:', participantIds);
          fetchUserData(participantIds);
        }
      }
    };

    // Set up event handlers - ONLY listen to VoiceChannelStateChanged for UI updates
    webSocket.setVoiceChannelStateChangedHandler(handleVoiceChannelStateChanged);
    webSocket.setVoiceChannelParticipantsHandler(handleVoiceChannelParticipants);
    webSocket.setVoiceChannelDeletedHandler(handleVoiceChannelDeleted);

    // Cleanup function
    return () => {
      // Clear the handlers when component unmounts or webSocket changes
      if (webSocket) {
        webSocket.setVoiceChannelStateChangedHandler(null);
        webSocket.setVoiceChannelParticipantsHandler(null);
        webSocket.setVoiceChannelDeletedHandler(null);
      }
    };
  }, [webSocket]);

  const handleGroupChatCreated = (newGroupChat) => {
    setGroupChats(prev => [...prev, newGroupChat]);
    // Automatically select the new group chat
    onChannelSelect(`gc-${newGroupChat.id}`);
  };

  const handleChannelCreated = async (channelData) => {
    try {
      const newChannel = await channelsService.createChannel(channelData);
      
      // Refresh channels to include the new one
      const updatedChannels = await channelsService.getChannelsForServer(selectedServer);
      setChannels(updatedChannels || []);
      
      // Automatically select the new channel if it's a text channel
      if (newChannel.type === 'text' || !newChannel.type) {
        onChannelSelect(newChannel.id);
      }
      
      console.log('Channel created successfully:', newChannel);
    } catch (error) {
      console.error('Failed to create channel:', error);
      throw error; // Re-throw to let the modal handle the error
    }
  };

  const fetchGroupChats = async () => {
    if (!currentUser?.id) return;
    
    try {
      const groupChatsData = await groupChatsService.getGroupChatsForUser(currentUser.id);
      setGroupChats(groupChatsData || []);
    } catch (err) {
      console.error('Failed to fetch group chats:', err);
    }
  };

  // TODO need to make confirmation dialog
  const showLeaveServerConfirmation = () => {
    const serverName = getServerName();
    setConfirmDialog({
      isOpen: true,
      title: 'Leave Server',
      message: `Are you sure you want to leave "${serverName}"? This action cannot be undone.`,
      onConfirm: () => {
        handleLeaveServer();
        setConfirmDialog(prev => ({ ...prev, isOpen: false }));
      },
      variant: 'danger'
    });
  };

  const handleLeaveServer = async () => {
    if (!selectedServer || selectedServer === 'home' || !currentUser?.id) return;

    try {
      // Leave the server
      await serverMembersService.leaveServer(selectedServer, currentUser.id);
      
      // Refresh the servers list
      await onRefreshServers();
      
      // Navigate back to home
      onServerSelect('home');
      onChannelSelect(null);
    } catch (error) {
      console.error('Failed to leave server:', error);
      alert('Failed to leave server. Please try again.');
    }
  };

  const showLeaveGroupChatConfirmation = (groupChat) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Leave Group Chat',
      message: `Are you sure you want to leave "${groupChat.name}"? This action cannot be undone.`,
      onConfirm: () => {
        handleLeaveGroupChat(groupChat.id);
        setConfirmDialog(prev => ({ ...prev, isOpen: false }));
      },
      variant: 'danger'
    });
  };

  const handleLeaveGroupChat = async (groupChatId) => {
    if (!currentUser?.id) return;

    try {
      // Leave the group chat
      await groupChatsService.leaveGroupChat(groupChatId, currentUser.id);
      
      // Remove the group chat from local state
      setGroupChats(prev => prev.filter(gc => gc.id !== groupChatId));
      
      // If the user was viewing this group chat, clear the selection
      if (selectedChannel === `gc-${groupChatId}`) {
        onChannelSelect(null);
      }
    } catch (error) {
      console.error('Failed to leave group chat:', error);
      alert('Failed to leave group chat. Please try again.');
    }
  };

  const renderHomeView = () => (
    <>
      <div className="channel-category">
        <div className="category-header">Direct Messages</div>
        {directMessages.map(dm => {
          const displayName = dm.otherParticipant?.displayName || dm.otherParticipant?.username || 'Unknown User';
          
          return (
            <div
              key={`dm-${dm.id}`}
              className={`channel-item ${selectedChannel === `dm-${dm.id}` ? 'selected' : ''}`}
              onClick={() => onChannelSelect(`dm-${dm.id}`)}
            >
              <span className="channel-icon">💬</span>
              <span className="channel-name">{displayName}</span>
              <OnlineIndicator 
                userId={dm.otherParticipant?.id} 
                onlineUsers={onlineUsers} 
                showText={false} 
              />
            </div>
          );
        })}
      </div>
      <div className="channel-category">
        <div className="category-header">Group Chats</div>
        {groupChats.map(gc => (
          <div key={`gc-${gc.id}`} className="channel-item-container">
            <div
              className={`channel-item ${selectedChannel === `gc-${gc.id}` ? 'selected' : ''}`}
              onClick={() => onChannelSelect(`gc-${gc.id}`)}
            >
              <span className="channel-icon">👥</span>
              {gc.name}
            </div>
            <button
              className="leave-channel-button"
              onClick={(e) => {
                e.stopPropagation();
                showLeaveGroupChatConfirmation(gc);
              }}
              title={`Leave ${gc.name}`}
            >
              ×
            </button>
          </div>
        ))}
        
        {/* Group Chat Actions */}
        <div className="channel-actions">
          <button 
            className="action-button create-group-chat-button"
            onClick={() => setIsCreateGroupChatModalOpen(true)}
            title="Create New Group Chat"
          >
            <span className="button-icon">+</span>
            Create New Group Chat
          </button>
          <button 
            className="action-button browse-group-chat-button"
            onClick={() => setIsGroupChatBrowserModalOpen(true)}
            title="Browse Group Chats"
          >
            <span className="button-icon">🔍</span>
            Browse Group Chats
          </button>
        </div>
      </div>
    </>
  );

  const renderServerView = () => {
    const textChannels = channels.filter(channel => channel.type === 'text' || !channel.type);
    const voiceChannels = channels.filter(channel => channel.type === 'voice');

    return (
      <>
        <div className="channel-category">
          <div className="category-header">Text Channels</div>
          {textChannels.map(channel => (
            <div
              key={channel.id}
              className={`channel-item ${selectedChannel === channel.id ? 'selected' : ''}`}
              onClick={() => onChannelSelect(channel.id)}
            >
              <span className="channel-icon">#</span>
              {channel.name}
            </div>
          ))}
        </div>
        {voiceChannels.length > 0 && (
          <div className="channel-category">
            <div className="category-header">Voice Channels</div>
            {voiceChannels.map(channel => {
              const participants = voiceChannelParticipants.get(channel.id) || new Set();
              const participantCount = participants.size;
              
              // Debug logging
              console.log(`Rendering voice channel ${channel.name} (${channel.id}):`, {
                participantCount,
                participants: Array.from(participants),
                hasParticipants: participantCount > 0
              });
              
              return (
                <div key={channel.id} className="voice-channel-container">
                  <div
                    className={`channel-item voice-channel ${selectedChannel === channel.id ? 'selected' : ''}`}
                    onClick={() => onVoiceChannelClick ? onVoiceChannelClick(channel) : onChannelSelect(channel.id)}
                  >
                    <span className="channel-icon">🔊</span>
                    <span className="channel-name">{channel.name}</span>
                    <span className="voice-channel-status">
                      <span className="participant-count">{participantCount}</span>
                    </span>
                  </div>
                  
                  {/* Voice channel participants list */}
                  {participantCount > 0 && (
                    <div className="voice-participants">
                      {Array.from(participants).map(userId => {
                        const user = userCache.get(userId);
                        const displayName = user?.displayName || user?.username || `User ${userId}`;
                        
                        console.log(`🎯 Rendering participant ${userId}:`, {
                          user,
                          displayName,
                          hasUser: !!user,
                          userKeys: user ? Object.keys(user) : 'no user'
                        });
                        
                        return (
                          <div key={userId} className="voice-participant">
                            <span className="participant-icon">👤</span>
                            <span className="participant-name">{displayName}</span>
                            <span className="participant-status">
                              <OnlineIndicator 
                                userId={userId} 
                                onlineUsers={onlineUsers} 
                                showText={false} 
                              />
                            </span>
                            {currentUser?.id === userId && (
                              <span className="self-indicator">(You)</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        
        {/* Create Channel Button */}
        <div className="channel-actions">
          <button 
            className="action-button create-channel-button"
            onClick={() => setIsCreateChannelModalOpen(true)}
            title="Create Channel"
          >
            <span className="button-icon">+</span>
            Create Channel
          </button>
        </div>
      </>
    );
  };

  return (
    <div className="channel-sidebar">
      <div className="server-header">
        <span className="server-name">{getServerName()}</span>
        {selectedServer !== 'home' && (
          <button 
            className="leave-server-button"
            onClick={() => showLeaveServerConfirmation()}
            title="Leave Server"
          >
            Leave Server
          </button>
        )}
      </div>
      <div className="channel-list">
        {loading ? (
          <div className="loading-message">Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : selectedServer === 'home' ? (
          renderHomeView()
        ) : (
          renderServerView()
        )}
      </div>

      <ConfirmationDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
        variant={confirmDialog.variant}
      />
      
      <CreateGroupChatModal
        isOpen={isCreateGroupChatModalOpen}
        onClose={() => setIsCreateGroupChatModalOpen(false)}
        currentUser={currentUser}
        onGroupChatCreated={handleGroupChatCreated}
      />
      
      <CreateChannelModal
        isOpen={isCreateChannelModalOpen}
        onClose={() => setIsCreateChannelModalOpen(false)}
        serverId={selectedServer}
        onCreateChannel={handleChannelCreated}
      />
      
      <GroupChatBrowserModal
        isOpen={isGroupChatBrowserModalOpen}
        onClose={() => setIsGroupChatBrowserModalOpen(false)}
        currentUser={currentUser}
        userGroupChats={groupChats}
        onRefreshGroupChats={fetchGroupChats}
      />
    </div>
  );
});

export default ChannelSidebar;

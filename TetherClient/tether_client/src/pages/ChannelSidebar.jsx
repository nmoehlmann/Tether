import React, { useState, useEffect, forwardRef } from 'react'
import { HiSpeakerWave, HiUsers, HiMicrophone, HiChatBubbleLeft, HiPlus, HiXMark, HiMagnifyingGlass, HiTrash, HiPencilSquare } from 'react-icons/hi2'
import { HiOutlineMicrophone } from 'react-icons/hi'
import '../styles/ChannelSidebar.css'
import { channelsService } from '../services/ChannelsService'
import { directMessageThreadsService } from '../services/DirectMessageThreadsService'
import { groupChatsService } from '../services/GroupChatsService'
import { serverMembersService } from '../services/ServerMembersService'
import { fileUploadService } from '../services/FileUploadService'
import CreateGroupChatModal from '../components/CreateGroupChatModal'
import CreateChannelModal from '../components/CreateChannelModal'
import GroupChatBrowserModal from '../components/GroupChatBrowserModal'
import EditServerModal from '../components/EditServerModal'
import ConfirmationDialog from '../components/ConfirmationDialog'
import OnlineIndicator from '../components/OnlineIndicator'
import UserAvatar from '../components/UserAvatar'
import LogoLoadingSpinner from '../components/LogoLoadingSpinner'

/**
 * ChannelSidebar - Shows channels, DMs, group chats, and voice channels
 * Displays different content based on whether "home" or a server is selected
 */
const ChannelSidebar = forwardRef(({ 
  selectedServer, 
  selectedChannel, 
  onChannelSelect, 
  onServerSelect, 
  currentUser, 
  servers, 
  onRefreshServers, 
  onlineUsers = new Set(), 
  onVoiceChannelClick, 
  webSocket, 
  voiceChannelUsers = new Map(), 
  currentVoiceChannel,
  directMessages,
  setDirectMessages,
  groupChats,
  setGroupChats,
  isMobile = false,
  mobileView = 'servers',
  onMobileBack
}, ref) => {
  const [channels, setChannels] = useState([])
  const [voiceChannels, setVoiceChannels] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [isCreateGroupChatModalOpen, setIsCreateGroupChatModalOpen] = useState(false)
  const [isCreateChannelModalOpen, setIsCreateChannelModalOpen] = useState(false)
  const [isGroupChatBrowserModalOpen, setIsGroupChatBrowserModalOpen] = useState(false)
  const [isEditServerModalOpen, setIsEditServerModalOpen] = useState(false)
  const [serverMember, setServerMember] = useState(null)

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    variant: 'danger'
  })
  
  // Get server name
  const getServerName = () => {
    if (selectedServer === 'home') return 'Home'
    const server = servers?.find(s => s.id === selectedServer)
    return server?.name || 'Select a Server'
  }

  // Get current server object
  const getCurrentServer = () => {
    if (selectedServer === 'home') return null
    return servers?.find(s => s.id === selectedServer) || null
  }

  // Handle server update
  const handleServerUpdated = async (updatedServer) => {
    // Refresh servers to get updated data
    await onRefreshServers()
  }

  // Helper function to get participants for a voice channel
  const getVoiceChannelParticipants = (channelId) => {
    console.log(`[CHANNEL-SIDEBAR] Getting participants for channel ${channelId}`)
    console.log(`[CHANNEL-SIDEBAR] - All voice channel users:`, Array.from(voiceChannelUsers.values()))
    
    // Get participants from voiceChannelUsers map
    const participants = Array.from(voiceChannelUsers.values()).filter(user => {
      // Convert both to numbers for comparison to handle string/number mismatches
      const userChannelId = parseInt(user.voiceChannelId || user.channelId)
      const targetChannelId = parseInt(channelId)
      const matches = userChannelId === targetChannelId
      
      console.log(`[CHANNEL-SIDEBAR] - User ${user.userId} (${user.userName}): userChannelId=${userChannelId}, targetChannelId=${targetChannelId}, matches=${matches}`)
      return matches
    })
    
    console.log(`[CHANNEL-SIDEBAR] - Filtered participants:`, participants)
    console.log(`[CHANNEL-SIDEBAR] - Current voice channel:`, currentVoiceChannel)
    console.log(`[CHANNEL-SIDEBAR] - Current user:`, currentUser)
    
    // Remove duplicates by userId (use Map to deduplicate)
    const uniqueParticipants = new Map()
    
    participants.forEach(user => {
      const userId = user.userId
      if (!uniqueParticipants.has(userId)) {
        uniqueParticipants.set(userId, user)
      }
    })
    
    // Convert back to array
    const uniqueParticipantsArray = Array.from(uniqueParticipants.values())
    
    // Only add current user if they're not already in the list AND they're actually in this voice channel
    if (currentVoiceChannel && 
        (currentVoiceChannel.id === channelId || currentVoiceChannel.id === parseInt(channelId))) {
      const currentUserExists = uniqueParticipantsArray.some(user => user.userId === currentUser?.id)
      if (!currentUserExists && currentUser) {
        console.log(`[ChannelSidebar] Adding current user to participants for channel ${channelId}`)
        uniqueParticipantsArray.push({
          userId: currentUser.id,
          id: currentUser.id,
          socketId: 'local', // Use 'local' for current user
          userName: currentUser.username,
          displayName: currentUser.displayName,
          username: currentUser.username,
          name: currentUser.displayName || currentUser.username,
          profilePictureUrl: currentUser.profilePictureUrl,
          voiceChannelId: channelId,
          channelId: channelId,
          isMuted: false // Default to unmuted
        })
      }
    }
    
    console.log(`[ChannelSidebar] Final participants for channel ${channelId}:`, uniqueParticipantsArray)
    return uniqueParticipantsArray
  }

  // Fetch channels when server changes
  useEffect(() => {
    const fetchChannels = async () => {
      if (!selectedServer || selectedServer === 'home') return;
      
      try {
        setLoading(true);
        setError(null);
        const serverChannels = await channelsService.getChannelsForServer(selectedServer);
        setChannels(serverChannels || []);
        
        // Separate voice channels
        const voiceChannels = serverChannels.filter(ch => ch.type === 'Voice');
        setVoiceChannels(voiceChannels);
        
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

  // Fetch server member permissions when server changes
  useEffect(() => {
    const fetchServerMember = async () => {
      if (!selectedServer || selectedServer === 'home' || !currentUser?.id) {
        setServerMember(null);
        return;
      }
      
      try {
        const member = await serverMembersService.getServerMember(selectedServer, currentUser.id);
        setServerMember(member);
      } catch (err) {
        console.error('Failed to fetch server member:', err);
        setServerMember(null);
      }
    };

    fetchServerMember();
  }, [selectedServer, currentUser]);

  // Check if current user can delete channels (admin or moderator)
  const canDeleteChannels = () => {
    return serverMember && (serverMember.isAdmin || serverMember.isModerator);
  };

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

  const handleDeleteChannel = (channel) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Channel',
      message: `Are you sure you want to delete "${channel.name}"? This action cannot be undone and all messages in this channel will be lost.`,
      onConfirm: () => confirmDeleteChannel(channel.id),
      variant: 'danger'
    });
  };

  const confirmDeleteChannel = async (channelId) => {
    try {
      await channelsService.deleteChannel(channelId);
      
      // Refresh channels to remove the deleted one
      const updatedChannels = await channelsService.getChannelsForServer(selectedServer);
      setChannels(updatedChannels || []);
      
      // If the deleted channel was selected, deselect it
      if (selectedChannel === channelId) {
        onChannelSelect(null);
      }
      
      console.log('Channel deleted successfully');
    } catch (error) {
      console.error('Failed to delete channel:', error);
      alert('Failed to delete channel. Please try again.');
    }
    setConfirmDialog({ ...confirmDialog, isOpen: false });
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
        {directMessages.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">No direct messages yet</span>
            <span className="empty-state-hint">Use the Friends button above to start conversations</span>
          </div>
        ) : (
          directMessages.map(dm => {
            const displayName = dm.otherParticipant?.displayName || dm.otherParticipant?.username || 'Unknown User';
            
            return (
              <div
                key={`dm-${dm.id}`}
                className={`channel-item ${selectedChannel === `dm-${dm.id}` ? 'selected' : ''}`}
                onClick={() => onChannelSelect(`dm-${dm.id}`)}
              >
                <span className="channel-icon"><HiChatBubbleLeft /></span>
                <span className="channel-name">{displayName}</span>
                <OnlineIndicator 
                  userId={dm.otherParticipant?.id} 
                  onlineUsers={onlineUsers} 
                  showText={false} 
                />
              </div>
            );
          })
        )}
      </div>
      <div className="channel-category">
        <div className="category-header">Group Chats</div>
        {groupChats.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">No group chats yet</span>
            <span className="empty-state-hint">Create or browse group chats below</span>
          </div>
        ) : (
          groupChats.map(gc => (
            <div key={`gc-${gc.id}`} className="channel-item-container">
              <div
              className={`channel-item ${selectedChannel === `gc-${gc.id}` ? 'selected' : ''}`}
              onClick={() => onChannelSelect(`gc-${gc.id}`)}
            >
              <span className="channel-icon"><HiUsers /></span>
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
              <HiXMark />
            </button>
          </div>
        )))}
        
        {/* Group Chat Actions */}
        <div className="channel-actions">
          <button 
            className="action-button create-group-chat-button"
            onClick={() => setIsCreateGroupChatModalOpen(true)}
            title="Create New Group Chat"
          >
            <span className="button-icon"><HiPlus /></span>
            Create New Group Chat
          </button>
          <button 
            className="action-button browse-group-chat-button"
            onClick={() => setIsGroupChatBrowserModalOpen(true)}
            title="Browse Group Chats"
          >
            <span className="button-icon"><HiMagnifyingGlass /></span>
            Browse Group Chats
          </button>
        </div>
      </div>
    </>
  );

  const renderServerView = () => {
    const textChannels = channels.filter(channel => channel.type === 'text' || !channel.type)
    const voiceChannels = channels.filter(channel => channel.type === 'voice')

    return (
      <>
        <div className="channel-category">
          <div className="category-header">Text Channels</div>
          {textChannels.map(channel => (
            <div
              key={channel.id}
              className={`channel-item ${selectedChannel === channel.id ? 'selected' : ''}`}
            >
              <div className="channel-main" onClick={() => onChannelSelect(channel.id)}>
                <span className="channel-icon">#</span>
                {channel.name}
              </div>
              {canDeleteChannels() && (
                <button
                  className="delete-channel-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteChannel(channel);
                  }}
                  title="Delete Channel"
                >
                  <HiTrash />
                </button>
              )}
            </div>
          ))}
        </div>
        {voiceChannels.length > 0 && (
          <div className="channel-category">
            <div className="category-header">Voice Channels</div>
            {voiceChannels.map(channel => {
              const participants = getVoiceChannelParticipants(channel.id)
              const isActive = participants.length > 0
              const isCurrentUserInChannel = participants.some(user => user.userId === currentUser?.id)
              
              // Show participants list if there are any participants OR if current user is in this channel
              const shouldShowParticipants = isActive || isCurrentUserInChannel
              
              return (
                <div key={channel.id} className="voice-channel-container">
                  <div
                    className={`channel-item voice-channel ${selectedChannel === channel.id ? 'selected' : ''} ${isCurrentUserInChannel ? 'joined' : ''}`}
                  >
                    <div 
                      className="channel-main"
                      onClick={() => onVoiceChannelClick ? onVoiceChannelClick(channel) : onChannelSelect(channel.id)}
                    >
                      <span className="channel-icon"><HiSpeakerWave /></span>
                      <span className="channel-name">{channel.name}</span>
                      {(isActive || isCurrentUserInChannel) && (
                        <span className="participant-count">
                          {participants.length}
                        </span>
                      )}
                    </div>
                    {canDeleteChannels() && (
                      <button
                        className="delete-channel-button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChannel(channel);
                        }}
                        title="Delete Channel"
                      >
                        <HiTrash />
                      </button>
                    )}
                  </div>
                  
                  {/* Voice channel participants, finally fixed */}
                  {shouldShowParticipants && (
                    <div className="voice-participants-list">
                      {participants.map(user => {
                        const isCurrentUser = user.userId === currentUser?.id
                        const displayName = user.userName || user.displayName || user.username || `User ${user.userId}`
                        const isMuted = user.isMuted || false
                        
                        return (
                          <div 
                            key={user.userId} 
                            className={`voice-participant ${isCurrentUser ? 'current-user' : ''}`}
                          >
                            <UserAvatar 
                              user={user} 
                              size="small" 
                              showStatus={false} 
                            />
                            <span className="participant-name">
                              {displayName}
                              {isCurrentUser && <span className="you-indicator">(you)</span>}
                            </span>
                            <div className="participant-controls">
                              <span className={`mute-indicator ${isMuted ? 'muted' : 'unmuted'}`}>
                                {isMuted ? <HiOutlineMicrophone /> : <HiMicrophone />}
                              </span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
        
        {/* Create Channel Button - Only for admins/moderators */}
        {canDeleteChannels() && (
          <div className="channel-actions">
            <button 
              className="action-button create-channel-button"
              onClick={() => setIsCreateChannelModalOpen(true)}
              title="Create Channel"
            >
              <span className="button-icon"><HiPlus /></span>
              Create Channel
            </button>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="channel-sidebar">
      {/* Mobile back button - only show when a channel/DM is selected */}
      {isMobile && mobileView === 'channels' && selectedChannel && (
        <div className="mobile-header">
          <button 
            className="mobile-back-button"
            onClick={onMobileBack}
            title="Back to channels"
          >
            ← Back
          </button>
          <div className="mobile-header-title">
            {selectedServer === 'home' ? 'Home' : getServerName()}
          </div>
        </div>
      )}
      
      <div className="server-header">
        {selectedServer !== 'home' && getCurrentServer() && (
          <div className="server-hero-container">
            {fileUploadService.getServerHeroImageUrl(getCurrentServer()) && (
              <div className="server-hero-image">
                <img 
                  src={fileUploadService.getServerHeroImageUrl(getCurrentServer())} 
                  alt={getServerName()} 
                />
              </div>
            )}
            <div className="server-header-content">
              <span className="server-name">{getServerName()}</span>
              <button 
                className="edit-server-button"
                onClick={() => setIsEditServerModalOpen(true)}
                title="Edit Server"
              >
                <HiPencilSquare />
              </button>
            </div>
          </div>
        )}
        {selectedServer === 'home' && (
          <div className="server-hero-container">
            <div className="server-header-content">
              <span className="server-name">{getServerName()}</span>
            </div>
          </div>
        )}
      </div>
      <div className="channel-list">
        {loading ? (
          <LogoLoadingSpinner text="Loading channels..." className="minimal" />
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : selectedServer === 'home' ? (
          renderHomeView()
        ) : (
          renderServerView()
        )}
      </div>

      {/* Leave Server Button - Only show for servers, not home */}
      {selectedServer !== 'home' && (
        <div className="channel-sidebar-footer">
          <button 
            className="leave-server-button"
            onClick={() => showLeaveServerConfirmation()}
            title="Leave Server"
          >
            <HiXMark />
            Leave Server
          </button>
        </div>
      )}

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

      <EditServerModal
        isOpen={isEditServerModalOpen}
        onClose={() => setIsEditServerModalOpen(false)}
        server={getCurrentServer()}
        onServerUpdated={handleServerUpdated}
      />
    </div>
  )
})

export default ChannelSidebar
import React, { useState, useEffect } from 'react'
import { HiUsers, HiDocumentChartBar } from 'react-icons/hi2'
import ServerSidebar from './ServerSidebar'
import ChannelSidebar from './ChannelSidebar'
import MainContent from './MainContent'
import ProfileIcon from '../components/ProfileIcon'
import FriendsModal from '../components/FriendsModal'
import VoiceChannelView from '../components/VoiceChannelView'
import GlobalSearch from '../components/GlobalSearch'
import ReportsModal from '../components/ReportsModal'
import { serversService } from '../services/ServersService'
import { channelsService } from '../services/ChannelsService'
import { directMessageThreadsService } from '../services/DirectMessageThreadsService'
import { groupChatsService } from '../services/GroupChatsService'
import { useWebSocket } from '../utils/useWebSocket'
import useSignalRVoiceState from '../hooks/useSignalRVoiceState'
import webRTCSignalingService from '../services/WebRTCSignalingService'
import {serverMembersService} from '../services/ServerMembersService'
import '../styles/Layout.css'

/**
 * Layout - Main application interface with three-panel layout
 * Manages servers, channels/DMs, messaging, and voice chat coordination
 */
const Layout = ({ children, currentUser, onLogout, onUserUpdate }) => {
  
  // Navigation state
  const [selectedServer, setSelectedServer] = useState('home')    
  const [selectedChannel, setSelectedChannel] = useState(null)   
  const [showFriendsModal, setShowFriendsModal] = useState(false) 
  const [showReportsModal, setShowReportsModal] = useState(false) 
  
  // Mobile navigation state - Discord-like behavior
  const [mobileView, setMobileView] = useState('channels') // Start with channels on mobile
  const [isMobile, setIsMobile] = useState(false)

  // Track whether a channel is actually selected to determine content visibility
  const showContent = selectedChannel && (!isMobile || mobileView === 'content') 
  
  // Data state  
  const [servers, setServers] = useState([])          
  const [channels, setChannels] = useState([])        
  const [directMessages, setDirectMessages] = useState([])  
  const [groupChats, setGroupChats] = useState([])    
  const [onlineUsers, setOnlineUsers] = useState(new Set())  
  const [currentServerMember, setCurrentServerMember] = useState(null)
  
  // WebSocket for real-time messaging and voice channel state management
  const webSocket = useWebSocket(currentUser)
  const {
    voiceChannelUsers,
    currentVoiceChannel,
    isConnecting: isVoiceConnecting,
    connectionError: voiceConnectionError,
    joinVoiceChannel,
    leaveVoiceChannel,
    isInVoiceChannel
  } = useSignalRVoiceState(currentUser, selectedServer, webSocket?.signalRService)
  
  const channelSidebarRef = React.useRef()

  // Mobile detection and responsive behavior
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth <= 768
      setIsMobile(mobile)
      if (!mobile) {
        setMobileView('channels') // Reset mobile view on desktop
      }
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Update mobile view when selections change
  useEffect(() => {
    if (isMobile) {
      if (selectedChannel) {
        setMobileView('content')
      } else if (selectedServer) {
        setMobileView('channels')
      } else {
        setMobileView('servers')
      }
    }
  }, [selectedServer, selectedChannel, isMobile])

  // Fetch current server member
  useEffect(() => {
    const fetchCurrentServerMember = async () => {
      if (!selectedServer || selectedServer === 'home' || !currentUser?.id) {
        setCurrentServerMember(null)
        return
      }

      try {
        const serverMember = await serverMembersService.getServerMember(selectedServer, currentUser.id)
        setCurrentServerMember(serverMember)
      } catch (error) {
        console.error('Failed to fetch server member:', error)
        setCurrentServerMember(null)
      }
    }

    fetchCurrentServerMember()
  }, [selectedServer, currentUser])

  // Fetch servers on component mount
  useEffect(() => {
    const fetchServers = async () => {
      if (!currentUser?.id) return
      
      try {
        const userServers = await serversService.getServersForUser(currentUser.id)
        setServers(userServers || [])
      } catch (error) {
        console.error('Failed to fetch servers:', error)
        setServers([])
      }
    }

    fetchServers()
  }, [currentUser])

  // Fetch channels when server changes (lazy loading)
  useEffect(() => {
    const fetchChannels = async () => {
      if (!selectedServer || selectedServer === 'home') {
        setChannels([]);
        return;
      }
      
      try {
        const serverChannels = await channelsService.getChannelsForServer(selectedServer);
        setChannels(serverChannels || []);
        // Auto-select first channel if available
        if (serverChannels && serverChannels.length > 0) {
          setSelectedChannel(serverChannels[0].id);
        } else {
          setSelectedChannel(null);
        }
      } catch (error) {
        console.error('Failed to fetch channels:', error);
        setChannels([]);
        setSelectedChannel(null);
      }
    };

    fetchChannels();
  }, [selectedServer]);

  // Fetch direct messages and group chats when home is selected
  useEffect(() => {
    const fetchHomeData = async () => {
      if (selectedServer !== 'home' || !currentUser?.id) return;
      
      try {
        const [dmThreads, groupChatsData] = await Promise.all([
          directMessageThreadsService.getThreadsForUser(currentUser.id),
          groupChatsService.getGroupChatsForUser(currentUser.id)
        ]);
        
        setDirectMessages(dmThreads || []);
        setGroupChats(groupChatsData || []);
        
        // Auto-select first DM if available and no channel is currently selected
        if (dmThreads && dmThreads.length > 0 && !selectedChannel) {
          setSelectedChannel(`dm-${dmThreads[0].id}`);
        }
      } catch (error) {
        console.error('Failed to fetch home data:', error);
        setDirectMessages([]);
        setGroupChats([]);
      }
    };

    fetchHomeData();
  }, [selectedServer, currentUser]);

  // Set up SignalR event handlers
  // Set up SignalR event handlers once
  useEffect(() => {
    // Handle user status changes (online/offline)
    webSocket.setUserStatusChangedHandler((userId, status) => {
      setOnlineUsers(prev => {
        const newSet = new Set(prev);
        if (status === 'online') {
          newSet.add(userId);
        } else {
          newSet.delete(userId);
        }
        return newSet;
      });
    });

    // Handle connection state changes
    webSocket.setConnectionStateChangedHandler((isConnected) => {
      // Update online users when connected
      if (isConnected) {
        const users = webSocket.getOnlineUsers();
        setOnlineUsers(new Set(users));
      } else {
        setOnlineUsers(new Set());
      }
    });

    // Get initial online users if already connected
    if (webSocket.isConnected) {
      const users = webSocket.getOnlineUsers();
      setOnlineUsers(new Set(users));
    }

    // Note: Voice channel state is now managed by useVoiceState hook
    // No more direct voice event handlers needed here
  }, []); // Empty dependency array - set up once

  // Join/leave channels and group chats when selection changes
  useEffect(() => {
    const handleChannelChange = async () => {
      if (!selectedChannel || !webSocket.isConnected) return;

      try {
        // Determine channel type and join appropriate room
        if (typeof selectedChannel === 'string' && selectedChannel.startsWith('gc-')) {
          // Group chat
          const groupChatId = parseInt(selectedChannel.replace('gc-', ''));
          await webSocket.joinGroupChat(groupChatId);
        } else if (typeof selectedChannel === 'string' && selectedChannel.startsWith('dm-')) {
          // Direct message thread
          const threadId = parseInt(selectedChannel.replace('dm-', ''));
          await webSocket.joinDirectMessageThread(threadId);
        } else {
          // Regular channel (number ID)
          await webSocket.joinChannel(selectedChannel);
        }
      } catch (error) {
        console.error('Failed to join channel/chat:', error);
      }
    };

    handleChannelChange();
  }, [selectedChannel, webSocket.isConnected]); // Only depend on connection state, not the whole object

  const handleServerSelect = (serverId) => {
    setSelectedServer(serverId);
    setSelectedChannel(null); // Reset channel selection when switching servers
    
    // Auto-select first DM when switching to home
    if (serverId === 'home' && directMessages.length > 0) {
      setSelectedChannel(`dm-${directMessages[0].id}`);
    }
  };

  // Channel selection handler - simplified
  const handleChannelSelect = (channelId) => {
    setSelectedChannel(channelId)
  }

  // Mobile back navigation
  const handleMobileBack = () => {
    if (mobileView === 'content') {
      setSelectedChannel(null) // This will trigger useEffect to set view to 'channels'
    } else if (mobileView === 'channels') {
      setSelectedServer('home') // Go back to home/servers
      setSelectedChannel(null)
    }
  }

  const refreshServers = async () => {
    if (!currentUser?.id) return;
    
    try {
      const userServers = await serversService.getServersForUser(currentUser.id);
      setServers(userServers || []);
    } catch (error) {
      console.error('Failed to refresh servers:', error);
    }
  };

  const handleFriendsToggle = () => {
    setShowFriendsModal(true);
  };

  const handleCloseFriendsModal = () => {
    setShowFriendsModal(false);
  };

  const handleReportsToggle = () => {
    setShowReportsModal(true);
  };

  const handleCloseReportsModal = () => {
    setShowReportsModal(false);
  };

  const handleVoiceChannelClick = async (channel) => {
    try {
      if (currentVoiceChannel?.id === channel.id) {
        // Already in this voice channel, no need to rejoin
        return;
      }

      // DUAL APPROACH: SignalR for UI state + WebRTC for actual voice communication
      
      // 1. Join via SignalR for UI state and presence updates
      const signalRSuccess = await joinVoiceChannel(channel.id, channel.name);
      
      if (signalRSuccess) {
        
        // 2. Join via WebRTC for actual voice communication
        try {
          await webRTCSignalingService.joinVoiceChannel(channel.id, currentUser.id, currentUser.username);
          
          // Clear regular channel selection to show voice channel view
          setSelectedChannel(null);
        } catch (webrtcError) {
          console.error('WebRTC connection failed:', webrtcError);
          // Don't leave SignalR channel if WebRTC fails - user can still see others in voice
          alert('Voice communication failed, but you can still see who\'s in the channel. Check your microphone permissions.');
        }
      } else {
        console.error('SignalR voice channel join failed');
        alert('Failed to join voice channel. Please try again.');
      }
    } catch (error) {
      console.error('Failed to join voice channel:', error);
      alert('Failed to join voice channel. Please try again.');
    }
  };

  const handleLeaveVoiceChannel = async () => {
    try {
      if (currentVoiceChannel) {
        
        // DUAL CLEANUP: Leave both WebRTC and SignalR
        
        // 1. Leave WebRTC voice connection
        try {
          webRTCSignalingService.leaveVoiceChannel();
        } catch (webrtcError) {
          console.warn('WebRTC leave error (non-critical):', webrtcError);
        }
        
        // 2. Leave SignalR for UI state updates
        await leaveVoiceChannel();
        
      }
    } catch (error) {
      console.error('Failed to leave voice channel:', error);
    }
  };

  return (
    <div className="layout">
      {/* Server Sidebar - Always visible */}
      <ServerSidebar 
        selectedServer={selectedServer} 
        onServerSelect={handleServerSelect}
        currentUser={currentUser}
        servers={servers}
        onRefreshServers={refreshServers}
        isMobile={isMobile}
      />
      
      {/* Channel Sidebar - Show when: desktop always, mobile only in channels view */}
      {(!isMobile || (isMobile && mobileView === 'channels')) && (
        <ChannelSidebar 
          ref={channelSidebarRef}
          selectedServer={selectedServer}
          selectedChannel={selectedChannel}
          onChannelSelect={handleChannelSelect}
          onServerSelect={handleServerSelect}
          currentUser={currentUser}
          servers={servers}
          onRefreshServers={refreshServers}
          onlineUsers={onlineUsers}
          onVoiceChannelClick={handleVoiceChannelClick}
          webSocket={webSocket}
          voiceChannelUsers={voiceChannelUsers}
          currentVoiceChannel={currentVoiceChannel}
          directMessages={directMessages}
          setDirectMessages={setDirectMessages}
          groupChats={groupChats}
          setGroupChats={setGroupChats}
          isMobile={isMobile}
          mobileView={mobileView}
          onMobileBack={handleMobileBack}
        />
      )}
      
      {/* Main Content - Show when content should be visible */}
      {showContent && (
        <div className="main-section">
          {/* Header with mobile back button and navigation */}
          <div className="layout-header">
            {isMobile && (
              <button 
                className="mobile-back-button"
                onClick={handleMobileBack}
                title="Back"
              >
                ← Back
              </button>
            )}
            
            {/* Only show header buttons on desktop */}
            {!isMobile && (
              <>
                <div className="header-buttons">
                  <button 
                    className="friends-button"
                    onClick={handleFriendsToggle}
                    title="Friends"
                  >
                    <HiUsers /> Friends
                  </button>
                  {selectedServer !== 'home' && (currentServerMember?.isAdmin == true || currentServerMember?.isModerator == true) && (
                    <button 
                      className="reports-button"
                      onClick={handleReportsToggle}
                      title="User Activity Report"
                    >
                      <HiDocumentChartBar /> Reports
                    </button>
                  )}
                  <GlobalSearch 
                    servers={servers}
                    directMessages={directMessages}
                    groupChats={groupChats}
                    onNavigate={(type, id) => {
                      if (type === 'server') {
                        setSelectedServer(id);
                        setSelectedChannel(null);
                      } else if (type === 'dm') {
                        setSelectedServer('home');
                        setSelectedChannel(`dm-${id}`);
                      } else if (type === 'groupchat') {
                        setSelectedServer('home');
                        setSelectedChannel(`gc-${id}`);
                      }
                    }}
                  />
                </div>
                
                <ProfileIcon 
                  user={currentUser}
                  onLogout={onLogout}
                  onUserUpdate={onUserUpdate}
                />
              </>
            )}
          </div>
          <MainContent 
            selectedServer={selectedServer}
            selectedChannel={selectedChannel}
            servers={servers}
            channels={channels}
            directMessages={directMessages}
            groupChats={groupChats}
            currentUser={currentUser}
            webSocket={webSocket}
            onlineUsers={onlineUsers}
          >
            {/* Show voice channel view when in a voice channel, otherwise show children */}
            {currentVoiceChannel ? (
              <VoiceChannelView
                voiceChannel={currentVoiceChannel}
                participants={Array.from(voiceChannelUsers.values())}
                currentUser={currentUser}
                isConnecting={isVoiceConnecting}
                connectionError={voiceConnectionError}
                onlineUsers={Array.from(onlineUsers)}
                onLeaveChannel={handleLeaveVoiceChannel}
                voiceService={webRTCSignalingService}
                isConnected={currentVoiceChannel !== null} // Pass voice connection state
              />
            ) : children}
          </MainContent>
        </div>
      )}
      
      {/* Mobile Bottom Navigation - Only show when not viewing content */}
      {isMobile && mobileView !== 'content' && (
        <div className="mobile-bottom-nav">
          <button 
            className="mobile-nav-button"
            onClick={handleFriendsToggle}
            title="Friends"
          >
            <HiUsers />
            <span>Friends</span>
          </button>
          {selectedServer !== 'home' && (currentServerMember?.isAdmin == true || currentServerMember?.isModerator == true) && (
            <button 
              className="mobile-nav-button"
              onClick={handleReportsToggle}
              title="Reports"
            >
              <HiDocumentChartBar />
              <span>Reports</span>
            </button>
          )}
          <div className="mobile-nav-spacer"></div>
          <div className="mobile-profile-container">
            <ProfileIcon 
              user={currentUser}
              onLogout={onLogout}
              onUserUpdate={onUserUpdate}
              isMobile={true}
            />
          </div>
        </div>
      )}
      <FriendsModal 
        isOpen={showFriendsModal}
        onClose={handleCloseFriendsModal}
        currentUser={currentUser}
        directMessages={directMessages}
        setDirectMessages={setDirectMessages}
        setSelectedServer={setSelectedServer}
        setSelectedChannel={setSelectedChannel}
        onlineUsers={onlineUsers}
      />

      {/* Reports Modal */}
      <ReportsModal 
        isOpen={showReportsModal}
        onClose={handleCloseReportsModal}
        selectedServer={selectedServer !== 'home' ? servers.find(s => s.id === selectedServer) : null}
      />
    </div>
  )
}

export default Layout
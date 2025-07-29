import React, { useState, useEffect } from 'react';
import ServerSidebar from './ServerSidebar';
import ChannelSidebar from './ChannelSidebar';
import MainContent from './MainContent';
import ProfileIcon from '../components/ProfileIcon';
import FriendsModal from '../components/FriendsModal';
import VoiceChannelView from '../components/VoiceChannelView';
import { serversService } from '../services/ServersService';
import { channelsService } from '../services/ChannelsService';
import { directMessageThreadsService } from '../services/DirectMessageThreadsService';
import { groupChatsService } from '../services/GroupChatsService';
import { useWebSocket } from '../utils/useWebSocket';
import WebRTCService from '../services/WebRTCService';
import '../styles/Layout.css';

const Layout = ({ children, currentUser, onLogout }) => {
  const [selectedServer, setSelectedServer] = useState('home');
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [currentVoiceChannel, setCurrentVoiceChannel] = useState(null);
  const [voiceChannelParticipants, setVoiceChannelParticipants] = useState([]);
  const [servers, setServers] = useState([]);
  const [channels, setChannels] = useState([]);
  const [directMessages, setDirectMessages] = useState([]);
  const [groupChats, setGroupChats] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  
  // WebRTC service instance
  const [webRTCService] = useState(() => new WebRTCService());
  
  // Ref to access ChannelSidebar functions
  const channelSidebarRef = React.useRef();

  // Initialize WebSocket connection and handlers
  const webSocket = useWebSocket(currentUser);

  // Fetch servers on component mount
  useEffect(() => {
    const fetchServers = async () => {
      if (!currentUser?.id) return;
      
      try {
        const userServers = await serversService.getServersForUser(currentUser.id);
        setServers(userServers || []);
      } catch (error) {
        console.error('Failed to fetch servers:', error);
        setServers([]);
      }
    };

    fetchServers();
  }, [currentUser]);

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
      } catch (error) {
        console.error('Failed to fetch home data:', error);
        setDirectMessages([]);
        setGroupChats([]);
      }
    };

    fetchHomeData();
  }, [selectedServer, currentUser]);

  // Set up WebSocket event handlers
  // Set up WebSocket event handlers once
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
      console.log('WebSocket connection state changed:', isConnected);
      // Update online users when connected
      if (isConnected) {
        const users = webSocket.getOnlineUsers();
        setOnlineUsers(new Set(users));
      } else {
        setOnlineUsers(new Set());
      }
    });

    // Voice channel event handlers
    webSocket.setUserJoinedVoiceChannelHandler((data) => {
      console.log('🟢 Layout: User joined voice channel:', data);
      
      // Handle both uppercase and lowercase property names from backend
      const voiceChannelId = data.VoiceChannelId || data.voiceChannelId;
      const userId = data.UserId || data.userId;
      const usersInChannel = data.UsersInChannel || data.usersInChannel;
      
      if (currentVoiceChannel && voiceChannelId === currentVoiceChannel.id) {
        if (usersInChannel) {
          console.log('🟢 Layout: Setting participants from UsersInChannel:', usersInChannel);
          setVoiceChannelParticipants(usersInChannel);
        } else {
          console.log('🟢 Layout: Adding single user to participants:', userId);
          setVoiceChannelParticipants(prev => {
            if (!prev.includes(userId)) {
              const newParticipants = [...prev, userId];
              console.log('🟢 Layout: New participants list:', newParticipants);
              return newParticipants;
            }
            return prev;
          });
        }
      }
    });

    webSocket.setUserLeftVoiceChannelHandler((data) => {
      console.log('🔴 Layout: User left voice channel:', data);
      
      // Handle both uppercase and lowercase property names from backend
      const voiceChannelId = data.VoiceChannelId || data.voiceChannelId;
      const userId = data.UserId || data.userId;
      const usersInChannel = data.UsersInChannel || data.usersInChannel;
      
      if (currentVoiceChannel && voiceChannelId === currentVoiceChannel.id) {
        if (usersInChannel) {
          console.log('🔴 Layout: Setting participants from UsersInChannel:', usersInChannel);
          setVoiceChannelParticipants(usersInChannel);
        } else {
          console.log('🔴 Layout: Removing single user from participants:', userId);
          setVoiceChannelParticipants(prev => {
            const newParticipants = prev.filter(id => id !== userId);
            console.log('🔴 Layout: New participants list:', newParticipants);
            return newParticipants;
          });
        }
      }
    });

    webSocket.setVoiceChannelParticipantsHandler((data) => {
      console.log('📋 Layout: Voice channel participants update:', data);
      
      // Handle both uppercase and lowercase property names from backend
      const voiceChannelId = data.VoiceChannelId || data.voiceChannelId;
      const usersInChannel = data.UsersInChannel || data.usersInChannel;
      
      if (currentVoiceChannel && voiceChannelId === currentVoiceChannel.id) {
        console.log('📋 Layout: Setting participants:', usersInChannel || []);
        setVoiceChannelParticipants(usersInChannel || []);
      }
    });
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
  };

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

  const handleVoiceChannelClick = async (channel) => {
    try {
      console.log(`Attempting to join voice channel: ${channel.name} (ID: ${channel.id})`);
      
      if (currentVoiceChannel?.id === channel.id) {
        // Already in this voice channel, no need to rejoin
        console.log('Already in this voice channel');
        return;
      }

      // Leave current voice channel if in one (this will automatically happen on backend)
      if (currentVoiceChannel) {
        console.log(`Leaving current voice channel: ${currentVoiceChannel.name}`);
        await webSocket.leaveVoiceChannel(currentUser.id);
        webRTCService.stopMedia();
        webRTCService.removeAllPeerConnections();
      }

      // Optimistically update the participant list before the WebSocket event
      if (channelSidebarRef.current?.handleCurrentUserJoinedVoiceChannel) {
        console.log('Applying optimistic update for user joining voice channel');
        channelSidebarRef.current.handleCurrentUserJoinedVoiceChannel(channel.id, currentUser.id);
      }

      // Join new voice channel
      console.log('Sending join voice channel request to WebSocket');
      await webSocket.joinVoiceChannel(channel.id, currentUser.id);
      setCurrentVoiceChannel(channel);
      setVoiceChannelParticipants([currentUser.id]); // Start with current user
      
      // Clear regular channel selection to show voice channel view
      setSelectedChannel(null);
      
      console.log(`Successfully joined voice channel: ${channel.name}`);
    } catch (error) {
      console.error('Failed to join voice channel:', error);
      alert('Failed to join voice channel. Please try again.');
    }
  };

  const handleLeaveVoiceChannel = async () => {
    try {
      if (currentVoiceChannel) {
        console.log(`Leaving voice channel: ${currentVoiceChannel.name}`);
        
        // Optimistically update the participant list
        if (channelSidebarRef.current?.handleCurrentUserLeftVoiceChannel) {
          console.log('Applying optimistic update for user leaving voice channel');
          channelSidebarRef.current.handleCurrentUserLeftVoiceChannel(currentUser.id);
        }
        
        await webSocket.leaveVoiceChannel(currentUser.id);
        webRTCService.stopMedia();
        webRTCService.removeAllPeerConnections();
      }
      
      setCurrentVoiceChannel(null);
      setVoiceChannelParticipants([]);
      
      console.log('Successfully left voice channel');
    } catch (error) {
      console.error('Failed to leave voice channel:', error);
    }
  };

  return (
    <div className="layout">
      <ServerSidebar 
        selectedServer={selectedServer} 
        onServerSelect={handleServerSelect}
        currentUser={currentUser}
        servers={servers}
        onRefreshServers={refreshServers}
      />
      <ChannelSidebar 
        ref={channelSidebarRef}
        selectedServer={selectedServer}
        selectedChannel={selectedChannel}
        onChannelSelect={setSelectedChannel}
        onServerSelect={handleServerSelect}
        currentUser={currentUser}
        servers={servers}
        onRefreshServers={refreshServers}
        onlineUsers={onlineUsers}
        onVoiceChannelClick={handleVoiceChannelClick}
        webSocket={webSocket}
      />
      <div className="main-section">
        {/* Header with Friends button, Voice Channel Disconnect button, and Profile */}
        <div className="layout-header">
          <div className="header-buttons">
            <button 
              className="friends-button"
              onClick={handleFriendsToggle}
              title="Friends"
            >
              👥 Friends
            </button>
            
            {/* Voice Channel Disconnect Button - only visible when in a voice channel */}
            {currentVoiceChannel && (
              <button 
                className="disconnect-voice-button"
                onClick={handleLeaveVoiceChannel}
                title={`Disconnect from ${currentVoiceChannel.name}`}
              >
                <span className="disconnect-text-full">🔊 Disconnect from {currentVoiceChannel.name}</span>
                <span className="disconnect-text-compact">🔊 Disconnect</span>
              </button>
            )}
          </div>
          
          <ProfileIcon 
            user={currentUser}
            onLogout={onLogout}
          />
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
              participants={voiceChannelParticipants}
              currentUser={currentUser}
              webSocket={webSocket}
              webRTCService={webRTCService}
              onlineUsers={Array.from(onlineUsers)}
              onLeaveChannel={handleLeaveVoiceChannel}
            />
          ) : children}
        </MainContent>
      </div>
      
      {/* Friends Modal */}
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
    </div>
  );
};

export default Layout;
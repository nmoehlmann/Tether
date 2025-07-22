import React, { useState, useEffect } from 'react';
import ServerSidebar from './ServerSidebar';
import ChannelSidebar from './ChannelSidebar';
import MainContent from './MainContent';
import ProfileIcon from '../components/ProfileIcon';
import FriendsModal from '../components/FriendsModal';
import { serversService } from '../services/ServersService';
import { channelsService } from '../services/ChannelsService';
import { directMessageThreadsService } from '../services/DirectMessageThreadsService';
import { groupChatsService } from '../services/GroupChatsService';
import '../styles/Layout.css';

const Layout = ({ children, currentUser, onLogout }) => {
  const [selectedServer, setSelectedServer] = useState('home');
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [servers, setServers] = useState([]);
  const [channels, setChannels] = useState([]);
  const [directMessages, setDirectMessages] = useState([]);
  const [groupChats, setGroupChats] = useState([]);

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

  const handleServerSelect = (serverId) => {
    setSelectedServer(serverId);
    setSelectedChannel(null); // Reset channel selection when switching servers
  };

  const handleFriendsToggle = () => {
    setShowFriendsModal(true);
  };

  const handleCloseFriendsModal = () => {
    setShowFriendsModal(false);
  };

  return (
    <div className="layout">
      <ServerSidebar 
        selectedServer={selectedServer} 
        onServerSelect={handleServerSelect}
        currentUser={currentUser}
      />
      <ChannelSidebar 
        selectedServer={selectedServer}
        selectedChannel={selectedChannel}
        onChannelSelect={setSelectedChannel}
        currentUser={currentUser}
        servers={servers}
      />
      <div className="main-section">
        {/* Header with Friends button and Profile */}
        <div className="layout-header">
          <button 
            className="friends-button"
            onClick={handleFriendsToggle}
            title="Friends"
          >
            👥 Friends
          </button>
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
        >
          {children}
        </MainContent>
      </div>
      
      {/* Friends Modal */}
      <FriendsModal 
        isOpen={showFriendsModal}
        onClose={handleCloseFriendsModal}
        currentUser={currentUser}
      />
    </div>
  );
};

export default Layout;
import React, { useState, useEffect } from 'react';
import '../styles/ChannelSidebar.css';
import { channelsService } from '../services/ChannelsService';
import { directMessageThreadsService } from '../services/DirectMessageThreadsService';
import { groupChatsService } from '../services/GroupChatsService';

const ChannelSidebar = ({ selectedServer, selectedChannel, onChannelSelect, currentUser, servers }) => {
  const [channels, setChannels] = useState([]);
  const [directMessages, setDirectMessages] = useState([]);
  const [groupChats, setGroupChats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Get server name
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
      } catch (err) {
        console.error('Failed to fetch channels:', err);
        setError('Failed to load channels');
        setChannels([]);
      } finally {
        setLoading(false);
      }
    };

    fetchChannels();
  }, [selectedServer]);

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
              {displayName}
            </div>
          );
        })}
      </div>
      <div className="channel-category">
        <div className="category-header">Group Chats</div>
        {groupChats.map(gc => (
          <div
            key={`gc-${gc.id}`}
            className={`channel-item ${selectedChannel === `gc-${gc.id}` ? 'selected' : ''}`}
            onClick={() => onChannelSelect(`gc-${gc.id}`)}
          >
            <span className="channel-icon">👥</span>
            {gc.name}
          </div>
        ))}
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
            {voiceChannels.map(channel => (
              <div
                key={channel.id}
                className={`channel-item ${selectedChannel === channel.id ? 'selected' : ''}`}
                onClick={() => onChannelSelect(channel.id)}
              >
                <span className="channel-icon">🔊</span>
                {channel.name}
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  return (
    <div className="channel-sidebar">
      <div className="server-header">
        {getServerName()}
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
    </div>
  );
};

export default ChannelSidebar;

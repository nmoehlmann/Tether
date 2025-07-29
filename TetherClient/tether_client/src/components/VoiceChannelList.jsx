import React, { useState, useEffect } from 'react';
import { voiceChannelsService } from '../services/VoiceChannelsService';
import VoiceChannel from './VoiceChannel';
import '../styles/VoiceChannelList.css';

const VoiceChannelList = ({ 
  serverId, 
  currentUser, 
  webSocket, 
  webRTCService, 
  onlineUsers 
}) => {
  const [voiceChannels, setVoiceChannels] = useState([]);
  const [activeVoiceChannel, setActiveVoiceChannel] = useState(null);
  const [voiceChannelStates, setVoiceChannelStates] = useState(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load voice channels when server changes
  useEffect(() => {
    if (serverId) {
      loadVoiceChannels();
      subscribeToServerVoiceUpdates();
    }
    
    return () => {
      if (serverId && webSocket) {
        webSocket.leaveServerForVoiceUpdates(serverId).catch(console.error);
      }
    };
  }, [serverId]);

  // Set up voice channel event handlers
  useEffect(() => {
    if (!webSocket) return;

    const handleVoiceChannelStateChanged = (data) => {
      console.log('Voice channel state changed:', data);
      setVoiceChannelStates(prev => {
        const newStates = new Map(prev);
        newStates.set(data.VoiceChannelId, {
          participants: data.UsersInChannel || [],
          userDetails: data.UserDetails || [],
          lastUpdate: data.Timestamp
        });
        return newStates;
      });
    };

    const handleVoiceChannelDeleted = (voiceChannelId) => {
      console.log('Voice channel deleted:', voiceChannelId);
      setVoiceChannels(prev => prev.filter(channel => channel.id !== voiceChannelId));
      setVoiceChannelStates(prev => {
        const newStates = new Map(prev);
        newStates.delete(voiceChannelId);
        return newStates;
      });
      
      // Close active voice channel if it was deleted
      if (activeVoiceChannel?.id === voiceChannelId) {
        setActiveVoiceChannel(null);
      }
    };

    webSocket.setVoiceChannelStateChangedHandler(handleVoiceChannelStateChanged);
    webSocket.setVoiceChannelDeletedHandler(handleVoiceChannelDeleted);

    return () => {
      webSocket.setVoiceChannelStateChangedHandler(null);
      webSocket.setVoiceChannelDeletedHandler(null);
    };
  }, [webSocket, activeVoiceChannel]);

  const loadVoiceChannels = async () => {
    if (!serverId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const channels = await voiceChannelsService.getVoiceChannelsForServer(serverId);
      setVoiceChannels(channels);
    } catch (err) {
      console.error('Failed to load voice channels:', err);
      setError('Failed to load voice channels');
    } finally {
      setLoading(false);
    }
  };

  const subscribeToServerVoiceUpdates = async () => {
    if (!webSocket || !serverId) return;
    
    try {
      await webSocket.joinServerForVoiceUpdates(serverId);
      console.log(`Subscribed to voice updates for server ${serverId}`);
    } catch (err) {
      console.error('Failed to subscribe to voice updates:', err);
    }
  };

  const handleJoinVoiceChannel = async (voiceChannel) => {
    if (!currentUser) {
      alert('Please log in to join voice channels');
      return;
    }

    try {
      setActiveVoiceChannel(voiceChannel);
    } catch (err) {
      console.error('Failed to join voice channel:', err);
      alert('Failed to join voice channel');
    }
  };

  const handleLeaveVoiceChannel = () => {
    setActiveVoiceChannel(null);
  };

  const createVoiceChannel = async (name) => {
    if (!serverId || !currentUser) return;
    
    try {
      const newChannel = await voiceChannelsService.createVoiceChannel({
        name,
        serverId,
        isPrivate: false
      });
      
      setVoiceChannels(prev => [...prev, newChannel]);
      return newChannel;
    } catch (err) {
      console.error('Failed to create voice channel:', err);
      alert('Failed to create voice channel');
      throw err;
    }
  };

  const getVoiceChannelParticipants = (channelId) => {
    const state = voiceChannelStates.get(channelId);
    return state ? state.participants : [];
  };

  const getVoiceChannelUserDetails = (channelId) => {
    const state = voiceChannelStates.get(channelId);
    return state ? state.userDetails : [];
  };

  if (loading) {
    return <div className="voice-channels-loading">Loading voice channels...</div>;
  }

  if (error) {
    return (
      <div className="voice-channels-error">
        <p>{error}</p>
        <button onClick={loadVoiceChannels}>Retry</button>
      </div>
    );
  }

  return (
    <div className="voice-channels-container">
      <div className="voice-channels-header">
        <h3>🔊 Voice Channels</h3>
        <button 
          className="create-voice-channel-btn"
          onClick={() => {
            const name = prompt('Enter voice channel name:');
            if (name) createVoiceChannel(name);
          }}
          title="Create Voice Channel"
        >
          +
        </button>
      </div>
      
      <div className="voice-channels-list">
        {voiceChannels.length === 0 ? (
          <div className="no-voice-channels">
            No voice channels available
          </div>
        ) : (
          voiceChannels.map(channel => {
            const participants = getVoiceChannelParticipants(channel.id);
            const userDetails = getVoiceChannelUserDetails(channel.id);
            const isActive = participants.length > 0;
            const isCurrentUserInChannel = participants.includes(currentUser?.id);
            
            return (
              <div 
                key={channel.id} 
                className={`voice-channel-item ${isActive ? 'active' : ''} ${isCurrentUserInChannel ? 'joined' : ''}`}
                onClick={() => handleJoinVoiceChannel(channel)}
              >
                <div className="voice-channel-info">
                  <span className="voice-channel-name">
                    🔊 {channel.name}
                  </span>
                  {isActive && (
                    <span className="voice-channel-count">
                      {participants.length} user{participants.length !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                
                {isActive && userDetails.length > 0 && (
                  <div className="voice-channel-participants-preview">
                    {userDetails.slice(0, 3).map(user => (
                      <div key={user.Id} className="participant-preview">
                        {user.Name || user.Username || `User ${user.Id}`}
                      </div>
                    ))}
                    {userDetails.length > 3 && (
                      <div className="participant-preview more">
                        +{userDetails.length - 3} more
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {activeVoiceChannel && (
        <VoiceChannel
          isOpen={true}
          onClose={handleLeaveVoiceChannel}
          channelName={activeVoiceChannel.name}
          channelId={activeVoiceChannel.id}
          participants={getVoiceChannelParticipants(activeVoiceChannel.id)}
          currentUser={currentUser}
          webSocket={webSocket}
          webRTCService={webRTCService}
          onlineUsers={onlineUsers}
        />
      )}
    </div>
  );
};

export default VoiceChannelList;

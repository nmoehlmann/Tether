import React, { useState, useEffect, useRef } from 'react';
import '../styles/VoiceChannel.css';

const VoiceChannel = ({ 
  isOpen, 
  onClose, 
  channelName, 
  channelId,
  participants = [], 
  currentUser, 
  webSocket,
  webRTCService,
  onlineUsers 
}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  const [connectionStates, setConnectionStates] = useState(new Map());
  const [currentParticipants, setCurrentParticipants] = useState(participants);
  
  const localVideoRef = useRef(null);
  const remoteVideoRefs = useRef(new Map());

  // Initialize WebRTC event handlers
  useEffect(() => {
    if (!webRTCService) return;

    webRTCService.setEventHandlers({
      onRemoteStreamAdded: (userId, stream) => {
        console.log(`Remote stream added for user ${userId}`);
        setRemoteStreams(prev => new Map(prev.set(userId, stream)));
        
        // Set the stream to the video element
        const videoElement = remoteVideoRefs.current.get(userId);
        if (videoElement && videoElement.srcObject !== stream) {
          videoElement.srcObject = stream;
        }
      },
      
      onRemoteStreamRemoved: (userId) => {
        console.log(`Remote stream removed for user ${userId}`);
        setRemoteStreams(prev => {
          const newMap = new Map(prev);
          newMap.delete(userId);
          return newMap;
        });
        
        // Clear the video element
        const videoElement = remoteVideoRefs.current.get(userId);
        if (videoElement) {
          videoElement.srcObject = null;
        }
      },
      
      onConnectionStateChanged: (userId, state) => {
        console.log(`Connection state changed for user ${userId}: ${state}`);
        setConnectionStates(prev => new Map(prev.set(userId, state)));
      },
      
      onIceCandidateGenerated: async (userId, candidate) => {
        try {
          if (channelId && currentUser?.id) {
            await webSocket.sendIceCandidate(channelId, currentUser.id, userId, candidate);
          }
        } catch (error) {
          console.error('Failed to send ICE candidate:', error);
        }
      }
    });

    return () => {
      webRTCService.setEventHandlers({});
    };
  }, [webRTCService, webSocket]);

  // Handle WebSocket voice channel events
  useEffect(() => {
    if (!webSocket) return;

    const handleUserJoined = async (data) => {
      console.log('User joined voice channel:', data);
      
      // Update participants list
      if (data.UsersInChannel) {
        setCurrentParticipants(data.UsersInChannel);
      }
      
      if (data.UserId !== currentUser?.id) {
        // Create offer for new user
        try {
          const offer = await webRTCService.createOffer(data.UserId);
          if (channelId && currentUser?.id) {
            await webSocket.sendOffer(channelId, currentUser.id, data.UserId, offer);
          }
        } catch (error) {
          console.error('Error creating offer for new user:', error);
        }
      }
    };

    const handleUserLeft = (data) => {
      console.log('User left voice channel:', data);
      
      // Update participants list
      if (data.UsersInChannel) {
        setCurrentParticipants(data.UsersInChannel);
      }
      
      webRTCService.removePeerConnection(data.UserId);
    };

    const handleVoiceChannelParticipants = (data) => {
      console.log('Voice channel participants:', data);
      if (data.UsersInChannel) {
        setCurrentParticipants(data.UsersInChannel);
      }
    };

    const handleReceiveOffer = async (data) => {
      console.log('Received offer from:', data.FromUserId);
      try {
        const offer = JSON.parse(data.Offer);
        const answer = await webRTCService.handleOffer(data.FromUserId, offer);
        if (channelId && currentUser?.id) {
          await webSocket.sendAnswer(channelId, currentUser.id, data.FromUserId, answer);
        }
      } catch (error) {
        console.error('Error handling offer:', error);
      }
    };

    const handleReceiveAnswer = async (data) => {
      console.log('Received answer from:', data.FromUserId);
      try {
        const answer = JSON.parse(data.Answer);
        await webRTCService.handleAnswer(data.FromUserId, answer);
      } catch (error) {
        console.error('Error handling answer:', error);
      }
    };

    const handleReceiveIceCandidate = async (data) => {
      console.log('Received ICE candidate from:', data.FromUserId);
      try {
        const candidate = JSON.parse(data.Candidate);
        await webRTCService.handleIceCandidate(data.FromUserId, candidate);
      } catch (error) {
        console.error('Error handling ICE candidate:', error);
      }
    };

    webSocket.setUserJoinedVoiceChannelHandler(handleUserJoined);
    webSocket.setUserLeftVoiceChannelHandler(handleUserLeft);
    webSocket.setVoiceChannelParticipantsHandler(handleVoiceChannelParticipants);
    webSocket.setReceiveOfferHandler(handleReceiveOffer);
    webSocket.setReceiveAnswerHandler(handleReceiveAnswer);
    webSocket.setReceiveIceCandidateHandler(handleReceiveIceCandidate);

    return () => {
      webSocket.setUserJoinedVoiceChannelHandler(null);
      webSocket.setUserLeftVoiceChannelHandler(null);
      webSocket.setVoiceChannelParticipantsHandler(null);
      webSocket.setReceiveOfferHandler(null);
      webSocket.setReceiveAnswerHandler(null);
      webSocket.setReceiveIceCandidateHandler(null);
    };
  }, [webSocket, webRTCService, currentUser, channelId]);

  // Update local video when stream changes
  useEffect(() => {
    if (localVideoRef.current && webRTCService) {
      const localStream = webRTCService.getLocalStream();
      if (localVideoRef.current.srcObject !== localStream) {
        localVideoRef.current.srcObject = localStream;
      }
    }
  }, [webRTCService, isConnected]);

  const handleJoinVoice = async () => {
    try {
      // Initialize media (audio only by default)
      await webRTCService.initializeMedia(isVideoEnabled);
      
      // Join voice channel via WebSocket
      if (channelId && currentUser?.id) {
        await webSocket.joinVoiceChannel(channelId, currentUser.id);
      }
      
      setIsConnected(true);
      console.log('Joined voice channel successfully');
    } catch (error) {
      console.error('Failed to join voice:', error);
      setIsConnected(false);
      alert('Failed to access microphone. Please check your permissions.');
    }
  };

  const handleLeaveVoice = async () => {
    try {
      // Leave voice channel via WebSocket
      if (currentUser?.id) {
        await webSocket.leaveVoiceChannel(currentUser.id);
      }
      
      webRTCService.stopMedia();
      webRTCService.removeAllPeerConnections();
      setIsConnected(false);
      setRemoteStreams(new Map());
      setConnectionStates(new Map());
      
      console.log('Left voice channel successfully');
    } catch (error) {
      console.error('Failed to leave voice:', error);
    }
  };

  const toggleMute = () => {
    if (webRTCService) {
      const newMuteState = !webRTCService.toggleAudio();
      setIsMuted(newMuteState);
    }
  };

  const toggleVideo = async () => {
    if (!webRTCService) return;
    
    try {
      if (!isVideoEnabled) {
        // Enable video - reinitialize media with video
        webRTCService.stopMedia();
        await webRTCService.initializeMedia(true);
        setIsVideoEnabled(true);
        
        // Update all peer connections with new stream
        const localStream = webRTCService.getLocalStream();
        webRTCService.peerConnections.forEach((peerConnection, userId) => {
          // Remove old tracks
          peerConnection.getSenders().forEach(sender => {
            peerConnection.removeTrack(sender);
          });
          
          // Add new tracks
          localStream.getTracks().forEach(track => {
            peerConnection.addTrack(track, localStream);
          });
        });
      } else {
        // Disable video
        webRTCService.toggleVideo();
        setIsVideoEnabled(false);
      }
    } catch (error) {
      console.error('Failed to toggle video:', error);
    }
  };

  const getParticipantName = (userId) => {
    // This would need to be passed as props or fetched from a service
    return `User ${userId}`;
  };

  if (!isOpen) return null;

  return (
    <div className="voice-channel-overlay" onClick={onClose}>
      <div className="voice-channel-container" onClick={(e) => e.stopPropagation()}>
        <div className="voice-channel-header">
          <h3>🔊 {channelName}</h3>
          <button className="close-voice-button" onClick={onClose}>×</button>
        </div>
        
        <div className="voice-channel-content">
          <div className="participants-section">
            <h4>Participants ({currentParticipants.length})</h4>
            <div className="participants-list">
              {currentParticipants.map(userId => {
                const isOnline = onlineUsers?.has(userId);
                const connectionState = connectionStates.get(userId);
                
                return (
                  <div key={userId} className="participant-item">
                    <div className="participant-avatar">
                      {getParticipantName(userId).charAt(0).toUpperCase()}
                    </div>
                    <div className="participant-info">
                      <span className="participant-name">{getParticipantName(userId)}</span>
                      <span className={`participant-status ${isOnline ? 'online' : 'offline'}`}>
                        {connectionState === 'connected' ? '🔊' : connectionState === 'connecting' ? '⏳' : isOnline ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          
          {isVideoEnabled && (
            <div className="video-section">
              <div className="video-grid">
                {/* Local video */}
                <div className="video-container local-video">
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="video-element"
                  />
                  <div className="video-label">You</div>
                </div>
                
                {/* Remote videos */}
                {Array.from(remoteStreams.keys()).map(userId => (
                  <div key={userId} className="video-container remote-video">
                    <video
                      ref={el => {
                        if (el) {
                          remoteVideoRefs.current.set(userId, el);
                        }
                      }}
                      autoPlay
                      playsInline
                      className="video-element"
                    />
                    <div className="video-label">{getParticipantName(userId)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        
        <div className="voice-channel-controls">
          {!isConnected ? (
            <button className="join-voice-button" onClick={handleJoinVoice}>
              🎤 Join Voice
            </button>
          ) : (
            <>
              <button 
                className={`control-button ${isMuted ? 'muted' : ''}`}
                onClick={toggleMute}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? '🔇' : '🎤'}
              </button>
              
              <button 
                className={`control-button ${isVideoEnabled ? 'active' : ''}`}
                onClick={toggleVideo}
                title={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
              >
                {isVideoEnabled ? '📹' : '📷'}
              </button>
              
              <button className="leave-voice-button" onClick={handleLeaveVoice}>
                📞 Leave
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default VoiceChannel;

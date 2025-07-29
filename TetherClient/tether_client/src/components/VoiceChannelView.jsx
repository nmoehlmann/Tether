import React, { useState, useEffect, useRef } from 'react';
import '../styles/VoiceChannelView.css';

const VoiceChannelView = ({ 
  voiceChannel,
  participants = [], 
  currentUser, 
  webSocket,
  webRTCService,
  onlineUsers,
  onLeaveChannel 
}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  const [connectionStates, setConnectionStates] = useState(new Map());
  const [participantDetails, setParticipantDetails] = useState(new Map());
  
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
          if (voiceChannel?.id && currentUser?.id) {
            await webSocket.sendIceCandidate(voiceChannel.id, currentUser.id, userId, candidate);
          }
        } catch (error) {
          console.error('Failed to send ICE candidate:', error);
        }
      }
    });

    return () => {
      webRTCService.setEventHandlers({});
    };
  }, [webRTCService, webSocket, voiceChannel, currentUser]);

  // Update participant details when participants prop changes
  useEffect(() => {
    console.log('🔄 VoiceChannelView: Participants updated:', participants);
    console.log('🔄 VoiceChannelView: OnlineUsers:', onlineUsers);
    
    // Create participant details from the participants list
    const newDetails = new Map();
    if (participants && Array.isArray(participants)) {
      console.log(`🔄 Processing ${participants.length} participants`);
      participants.forEach(userId => {
        // Check if we already have details for this user
        if (!newDetails.has(userId)) {
          // Try to get user details from onlineUsers or create basic entry
          // Make sure onlineUsers is an array before calling find
          let userDetails;
          if (Array.isArray(onlineUsers)) {
            userDetails = onlineUsers.find(user => user.id === userId);
          }
          
          // Fallback to basic user object if not found
          if (!userDetails) {
            userDetails = { Id: userId, Username: `User ${userId}`, id: userId };
          }
          
          newDetails.set(userId, userDetails);
          console.log(`🔄 Added participant details for user ${userId}:`, userDetails);
        }
      });
    }
    setParticipantDetails(newDetails);
    console.log('🔄 VoiceChannelView: ParticipantDetails updated:', newDetails);
  }, [participants, onlineUsers]);

  // Handle WebSocket voice channel events for WebRTC only - don't interfere with participant management
  useEffect(() => {
    if (!webSocket) return;

    const handleUserJoined = async (data) => {
      console.log('🎵 VoiceChannelView: User joined voice channel for WebRTC:', data);
      
      // Handle both uppercase and lowercase property names from backend
      const userId = data.UserId || data.userId;
      
      // Only create offer if we're connected, have local stream, and it's not the current user
      if (userId && userId !== currentUser?.id && isConnected && webRTCService.getLocalStream()) {
        try {
          console.log(`🤝 Creating offer for new user ${userId}`);
          const offer = await webRTCService.createOffer(userId);
          if (voiceChannel?.id && currentUser?.id) {
            await webSocket.sendOffer(voiceChannel.id, currentUser.id, userId, offer);
          }
        } catch (error) {
          console.error('Error creating offer for new user:', error);
        }
      } else {
        console.log('⏭️ Skipping offer creation:', {
          userId: userId,
          isCurrentUser: userId === currentUser?.id,
          isConnected,
          hasLocalStream: !!webRTCService.getLocalStream()
        });
      }
    };

    const handleUserLeft = (data) => {
      console.log('🎵 VoiceChannelView: User left voice channel for WebRTC:', data);
      
      // Handle both uppercase and lowercase property names from backend
      const userId = data.UserId || data.userId;
      
      // Clean up WebRTC connection
      if (userId) {
        webRTCService.removePeerConnection(userId);
      }
    };

    const handleReceiveOffer = async (data) => {
      // Handle both uppercase and lowercase property names from backend
      const fromUserId = data.FromUserId || data.fromUserId;
      const offerData = data.Offer || data.offer;
      
      console.log('Received offer from:', fromUserId);
      try {
        // Parse offer if it's a string, otherwise use as-is
        const offer = typeof offerData === 'string' ? JSON.parse(offerData) : offerData;
        const answer = await webRTCService.handleOffer(fromUserId, offer);
        if (voiceChannel?.id && currentUser?.id) {
          await webSocket.sendAnswer(voiceChannel.id, currentUser.id, fromUserId, answer);
        }
      } catch (error) {
        console.error('Error handling offer:', error);
      }
    };

    const handleReceiveAnswer = async (data) => {
      // Handle both uppercase and lowercase property names from backend
      const fromUserId = data.FromUserId || data.fromUserId;
      const answerData = data.Answer || data.answer;
      
      console.log('Received answer from:', fromUserId);
      try {
        // Parse answer if it's a string, otherwise use as-is
        const answer = typeof answerData === 'string' ? JSON.parse(answerData) : answerData;
        await webRTCService.handleAnswer(fromUserId, answer);
      } catch (error) {
        console.error('Error handling answer:', error);
      }
    };

    const handleReceiveIceCandidate = async (data) => {
      // Handle both uppercase and lowercase property names from backend
      const fromUserId = data.FromUserId || data.fromUserId;
      const candidateData = data.Candidate || data.candidate;
      
      console.log('Received ICE candidate from:', fromUserId);
      try {
        // Parse candidate if it's a string, otherwise use as-is
        const candidate = typeof candidateData === 'string' ? JSON.parse(candidateData) : candidateData;
        await webRTCService.handleIceCandidate(fromUserId, candidate);
      } catch (error) {
        console.error('Error handling ICE candidate:', error);
      }
    };

    // Set up WebRTC signaling event handlers only - don't interfere with Layout's participant management
    webSocket.setReceiveOfferHandler(handleReceiveOffer);
    webSocket.setReceiveAnswerHandler(handleReceiveAnswer);
    webSocket.setReceiveIceCandidateHandler(handleReceiveIceCandidate);
    
    // Add additional listeners for WebRTC coordination only - these should NOT replace Layout's handlers
    const originalUserJoinedHandler = webSocket.userJoinedVoiceChannelHandler;
    const originalUserLeftHandler = webSocket.userLeftVoiceChannelHandler;
    
    // Create composite handlers that call both Layout's handler and our WebRTC handler
    const compositeUserJoinedHandler = (data) => {
      // Call Layout's handler first
      if (originalUserJoinedHandler) {
        originalUserJoinedHandler(data);
      }
      // Then call our WebRTC handler
      handleUserJoined(data);
    };
    
    const compositeUserLeftHandler = (data) => {
      // Call Layout's handler first
      if (originalUserLeftHandler) {
        originalUserLeftHandler(data);
      }
      // Then call our WebRTC handler
      handleUserLeft(data);
    };
    
    // Set the composite handlers
    webSocket.setUserJoinedVoiceChannelHandler(compositeUserJoinedHandler);
    webSocket.setUserLeftVoiceChannelHandler(compositeUserLeftHandler);

    return () => {
      // Clean up only the handlers we set
      webSocket.setReceiveOfferHandler(null);
      webSocket.setReceiveAnswerHandler(null);
      webSocket.setReceiveIceCandidateHandler(null);
      
      // Restore original handlers
      webSocket.setUserJoinedVoiceChannelHandler(originalUserJoinedHandler);
      webSocket.setUserLeftVoiceChannelHandler(originalUserLeftHandler);
    };
  }, [webSocket, webRTCService, currentUser, voiceChannel, isConnected]);

  // Auto-connect when component mounts
  useEffect(() => {
    if (voiceChannel && currentUser && !isConnected) {
      handleConnectToVoice();
    }
  }, [voiceChannel, currentUser]);

  // Update local video when stream changes
  useEffect(() => {
    if (localVideoRef.current && webRTCService) {
      const localStream = webRTCService.getLocalStream();
      if (localVideoRef.current.srcObject !== localStream) {
        localVideoRef.current.srcObject = localStream;
      }
    }
  }, [webRTCService, isConnected, isVideoEnabled]);

  const handleConnectToVoice = async () => {
    try {
      // Initialize media (audio only by default)
      await webRTCService.initializeMedia(false);
      setIsConnected(true);
      setIsMuted(false);
      
      console.log('Connected to voice channel successfully');
    } catch (error) {
      console.error('Failed to connect to voice:', error);
      alert('Failed to access microphone. Please check your permissions.');
    }
  };

  const handleDisconnectFromVoice = async () => {
    try {
      webRTCService.stopMedia();
      webRTCService.removeAllPeerConnections();
      setIsConnected(false);
      setIsVideoEnabled(false);
      setRemoteStreams(new Map());
      setConnectionStates(new Map());
      
      // Leave the voice channel and return to previous view
      if (onLeaveChannel) {
        onLeaveChannel();
      }
      
      console.log('Disconnected from voice channel');
    } catch (error) {
      console.error('Failed to disconnect from voice:', error);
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
    const details = participantDetails.get(userId);
    return details?.Name || details?.Username || `User ${userId}`;
  };

  const getVideoStreamsToDisplay = () => {
    const streams = [];
    
    // Add local video if enabled
    if (isVideoEnabled && webRTCService.getLocalStream()) {
      streams.push({
        userId: currentUser?.id,
        stream: webRTCService.getLocalStream(),
        name: 'You',
        isLocal: true
      });
    }
    
    // Add remote video streams
    remoteStreams.forEach((stream, userId) => {
      // Only show if the stream has video tracks
      const videoTracks = stream.getVideoTracks();
      if (videoTracks.length > 0 && videoTracks[0].enabled) {
        streams.push({
          userId,
          stream,
          name: getParticipantName(userId),
          isLocal: false
        });
      }
    });
    
    return streams;
  };

  const videoStreams = getVideoStreamsToDisplay();
  const hasVideoStreams = videoStreams.length > 0;

  return (
    <div className="voice-channel-view">
      {/* Header */}
      <div className="voice-channel-header">
        <div className="voice-channel-info">
          <h2>🔊 {voiceChannel?.name}</h2>
          <span className="participant-count">
            {participants.length} participant{participants.length !== 1 ? 's' : ''}
          </span>
        </div>
        
        <button 
          className="leave-voice-btn"
          onClick={handleDisconnectFromVoice}
          title="Leave Voice Channel"
        >
          📞 Leave Channel
        </button>
      </div>

      {/* Main Content Area */}
      <div className="voice-channel-content">
        {hasVideoStreams ? (
          <div className="video-grid">
            {videoStreams.map(({ userId, stream, name, isLocal }) => (
              <div key={userId} className={`video-container ${isLocal ? 'local' : 'remote'}`}>
                <video
                  ref={isLocal ? localVideoRef : (el) => {
                    if (el) {
                      remoteVideoRefs.current.set(userId, el);
                      if (el.srcObject !== stream) {
                        el.srcObject = stream;
                      }
                    }
                  }}
                  autoPlay
                  muted={isLocal}
                  playsInline
                  className="video-element"
                />
                <div className="video-overlay">
                  <span className="participant-name">{name}</span>
                  {connectionStates.get(userId) === 'connecting' && (
                    <span className="connection-status">Connecting...</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-video-state">
            <div className="no-video-message">
              <div className="voice-icon">🎤</div>
              <h3>Voice-only conversation</h3>
              <p>Turn on your camera or wait for others to share their video</p>
              
              {/* Participant list for voice-only mode */}
              <div className="voice-participants-list">
                <h4>Participants in voice channel:</h4>
                <div className="participants-grid">
                  {participants.map(userId => {
                    const details = participantDetails.get(userId);
                    const connectionState = connectionStates.get(userId);
                    const isCurrentUser = userId === currentUser?.id;
                    
                    return (
                      <div key={userId} className={`voice-participant ${isCurrentUser ? 'current-user' : ''}`}>
                        <div className="participant-avatar">
                          {getParticipantName(userId).charAt(0).toUpperCase()}
                        </div>
                        <div className="participant-info">
                          <span className="participant-name">
                            {getParticipantName(userId)}
                            {isCurrentUser && ' (You)'}
                          </span>
                          <span className="participant-status">
                            {connectionState === 'connected' ? '🔊 Connected' : 
                             connectionState === 'connecting' ? '⏳ Connecting' : 
                             '🔇 Disconnected'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="voice-controls">
        <button 
          className={`control-btn ${isMuted ? 'muted' : 'active'}`}
          onClick={toggleMute}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? '🔇' : '🎤'}
          <span>{isMuted ? 'Unmute' : 'Mute'}</span>
        </button>
        
        <button 
          className={`control-btn ${isVideoEnabled ? 'active' : ''}`}
          onClick={toggleVideo}
          title={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
        >
          {isVideoEnabled ? '📹' : '📷'}
          <span>{isVideoEnabled ? 'Stop Video' : 'Start Video'}</span>
        </button>
        
        <button 
          className="control-btn disconnect"
          onClick={handleDisconnectFromVoice}
          title="Leave Voice Channel"
        >
          📞
          <span>Leave</span>
        </button>
      </div>
    </div>
  );
};

export default VoiceChannelView;

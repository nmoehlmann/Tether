import React, { useState, useEffect } from 'react'
import { HiSpeakerWave } from 'react-icons/hi2'
import VoiceControls from './VoiceControls'
import VideoGrid from './VideoGrid'
import AudioParticipantsList from './AudioParticipantsList'
import ConnectionStatus from './ConnectionStatus'
import '../styles/VoiceChannelView.css'

const VoiceChannelView = ({ 
  voiceChannel,
  participants = [], 
  currentUser, 
  onlineUsers,
  onLeaveChannel,
  voiceService, // Voice service passed from Layout that manages connections
  isConnected: voiceConnected = false // Voice connection state from Layout's useVoiceState
}) => {
  const [isMuted, setIsMuted] = useState(false)
  const [isVideoEnabled, setIsVideoEnabled] = useState(false)
  const [remoteStreams, setRemoteStreams] = useState(new Map())
  const [remoteUsers, setRemoteUsers] = useState([])
  const [localStream, setLocalStream] = useState(null)

  // Set up event handlers for the passed voice service
  useEffect(() => {
    if (!voiceService) return;
    
    console.log('Setting up Voice service event handlers...');

    // Store the original callbacks from useVoiceState hook
    const originalOnUserJoined = voiceService.onUserJoined;
    const originalOnUserLeft = voiceService.onUserLeft;

    // Set up event handlers
    voiceService.onConnectionStateChanged = (state) => {
      console.log('Connection state:', state);
      // Connection state is now managed by Layout via useVoiceState
    };

    voiceService.onLocalStreamReady = (stream) => {
      console.log('Local stream ready');
      setLocalStream(stream);
      
      // Enable video if stream has video tracks
      const hasVideo = stream.getVideoTracks().length > 0;
      if (hasVideo) {
        setIsVideoEnabled(true);
        console.log('Video enabled automatically');
      }
    };

    voiceService.onRemoteStreamAdded = (socketId, stream) => {
      console.log('Remote stream added from:', socketId);
      console.log('Stream details:', {
        socketId,
        streamId: stream.id,
        tracks: stream.getTracks().length,
        audioTracks: stream.getAudioTracks().length,
        videoTracks: stream.getVideoTracks().length
      });
      setRemoteStreams(prev => {
        console.log('Updating remoteStreams map - before:', prev.size);
        const newMap = new Map(prev.set(socketId, stream));
        console.log('Updating remoteStreams map - after:', newMap.size);
        return newMap;
      });
    };

    voiceService.onRemoteStreamRemoved = (socketId) => {
      console.log('Remote stream removed:', socketId);
      setRemoteStreams(prev => {
        const newMap = new Map(prev);
        newMap.delete(socketId);
        return newMap;
      });
    };

    voiceService.onUserJoined = (user) => {
      console.log('User joined:', user);
      setRemoteUsers(prev => [...prev.filter(u => u.socketId !== user.socketId), user]);
      
      // Call the original useVoiceState callback to update sidebar
      if (originalOnUserJoined) {
        console.log('Calling original useVoiceState onUserJoined callback');
        originalOnUserJoined(user);
      }
    };

    voiceService.onUserLeft = (user) => {
      console.log('User left:', user);
      setRemoteUsers(prev => prev.filter(u => u.socketId !== user.socketId));
      
      // Call the original useVoiceState callback to update sidebar
      if (originalOnUserLeft) {
        console.log('Calling original useVoiceState onUserLeft callback');
        originalOnUserLeft(user);
      }
    };

    return () => {
      // Clean up event handlers when component unmounts
      console.log('Cleaning up VoiceChannelView event handlers');
    };
  }, [voiceService]);

  // Merge participants from props with remoteUsers from WebRTC events
  // This ensures we have complete user data (displayName, username) from existing users
  const getMergedRemoteUsers = () => {
    const merged = [...remoteUsers];
    
    console.log('Merging participants data:', {
      participantsFromProps: participants,
      remoteUsersFromEvents: remoteUsers,
      participantsCount: participants.length,
      remoteUsersCount: remoteUsers.length
    });
    
    // Add any participants that aren't in remoteUsers yet (existing users when joining)
    participants.forEach(participant => {
      const existingIndex = merged.findIndex(user => 
        user.userId === participant.userId || user.socketId === participant.socketId
      );
      
      if (existingIndex === -1) {
        // Add missing participant (likely an existing user when we joined)
        console.log('Adding missing participant:', participant);
        merged.push({
          userId: participant.userId,
          socketId: participant.socketId,
          userName: participant.userName,
          displayName: participant.displayName,
          username: participant.username
        });
      } else {
        // Merge data to ensure we have the best user info
        console.log('Merging participant data:', { existing: merged[existingIndex], incoming: participant });
        merged[existingIndex] = {
          ...merged[existingIndex],
          userName: participant.userName || merged[existingIndex].userName,
          displayName: participant.displayName || merged[existingIndex].displayName,
          username: participant.username || merged[existingIndex].username
        };
      }
    });
    
    console.log('Final merged users:', merged);
    return merged;
  };

  const mergedRemoteUsers = getMergedRemoteUsers();

  // Voice channel joining is handled by Layout.jsx via useVoiceState hook
  // This component only displays the voice channel UI based on the current voice state

  const handleLeaveVoice = async () => {
    try {
      console.log('Leaving voice channel...');
      await voiceService.leaveVoiceChannel();
      
      if (onLeaveChannel) {
        onLeaveChannel();
      }
    } catch (error) {
      console.error('Error leaving voice channel:', error);
    }
  };

  const toggleMute = () => {
    if (voiceService) {
      const enabled = voiceService.toggleMute();
      setIsMuted(!enabled);
      console.log(`Audio ${enabled ? 'enabled' : 'disabled'}`);
    }
  };

  const toggleVideo = async () => {
    if (voiceService) {
      try {
        const enabled = await voiceService.toggleVideo();
        setIsVideoEnabled(enabled);
        console.log(`Video ${enabled ? 'enabled' : 'disabled'}`);
      } catch (error) {
        console.error('Error toggling video:', error);
      }
    }
  };

  // Stops from double counting current user
  const currentUserInMerged = mergedRemoteUsers.some(user => user.userId === currentUser?.id);
  const totalParticipants = mergedRemoteUsers.length + (voiceConnected && !currentUserInMerged ? 1 : 0);

  return (
    <div className="voice-channel-view">
      <div className="voice-channel-header">
        <h3><HiSpeakerWave /> {voiceChannel?.name || 'Voice Channel'}</h3>
        <div className="participants-count">
          {totalParticipants} participant{totalParticipants !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="voice-content">
        <ConnectionStatus isConnected={voiceConnected} isConnecting={!voiceConnected} />
        
        {voiceConnected && (
          <div className="connected-view">
            {/* Video Grid - shows when video is enabled or there are remote streams */}
            {(isVideoEnabled || remoteStreams.size > 0) && (
              <VideoGrid
                localStream={localStream}
                remoteStreams={remoteStreams}
                remoteUsers={mergedRemoteUsers}
                currentUser={currentUser}
                isMuted={isMuted}
                isVideoEnabled={isVideoEnabled}
              />
            )}

            {/* Audio-only participants - shows when no video */}
            {!isVideoEnabled && remoteStreams.size === 0 && (
              <AudioParticipantsList
                currentUser={currentUser}
                remoteUsers={mergedRemoteUsers}
                isMuted={isMuted}
              />
            )}
          </div>
        )}
      </div>

      {/* Voice Controls - Always visible */}
      <VoiceControls
        isMuted={isMuted}
        isVideoEnabled={isVideoEnabled}
        isConnected={voiceConnected} // Use the connection state from Layout
        onToggleMute={toggleMute}
        onToggleVideo={toggleVideo}
        onLeaveChannel={handleLeaveVoice}
      />
    </div>
  )
}

export default VoiceChannelView

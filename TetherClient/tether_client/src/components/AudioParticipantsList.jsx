import React from 'react'
import { HiMicrophone } from 'react-icons/hi2'
import UserAvatar from './UserAvatar'
import '../styles/AudioParticipantsList.css'

/**
 * AudioParticipantsList - Shows participants in audio-only voice channels
 */
const AudioParticipantsList = ({ 
  currentUser,    
  remoteUsers,    
  isMuted        
}) => {
  
  // Filter out current user from remoteUsers to prevent duplicates
  const filteredRemoteUsers = remoteUsers.filter(user => 
    user.userId !== currentUser?.id
  );

  console.log('[AudioParticipantsList] Filtering duplicates:', {
    currentUserId: currentUser?.id,
    originalRemoteUsers: remoteUsers.length,
    filteredRemoteUsers: filteredRemoteUsers.length,
    removedDuplicates: remoteUsers.length - filteredRemoteUsers.length
  });

  return (
    <div className="audio-participants">
      
      {/* Local user section */}
      <div className="audio-participant">
        <UserAvatar 
          user={currentUser} 
          size="large"           
          showStatus={false}     
        />
        <span className="participant-name">
          {currentUser?.displayName || currentUser?.username || 'You'}
        </span>
        <div className="participant-status">
          {!isMuted && <span><HiMicrophone /></span>}
        </div>
      </div>
      
      {/* Remote users (filtered to exclude current user) */}
      {filteredRemoteUsers.map(user => (
        <div key={user.socketId} className="audio-participant">
          <UserAvatar 
            user={user} 
            size="small"           
            showStatus={false}     
          />
          <span className="participant-name">
            {user.userName || user.userId}
          </span>
          {/* TODO: Connect to real mute status from WebRTC */}
          <div className="participant-status">
            <span><HiMicrophone /></span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default AudioParticipantsList;

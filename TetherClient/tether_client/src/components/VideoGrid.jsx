import React from 'react'
import '../styles/VideoGrid.css'
import UserAvatar from './UserAvatar'

/**
 * Simplified Video Participant Component
 */
const VideoParticipant = ({ stream, user, isLocal, className }) => {
  const videoRef = React.useRef(null)

  React.useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream
      console.log('🎥 Set video stream:', {
        userId: user?.userId || 'local',
        hasVideo: stream.getVideoTracks().length > 0,
        hasAudio: stream.getAudioTracks().length > 0
      })
    }
  }, [stream])

  const hasVideo = stream && stream.getVideoTracks().length > 0;

  return (
    <div className={`video-participant ${className || ''}`}>
      {hasVideo ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal} // Only mute local video to prevent echo
          className="video-element"
        />
      ) : (
        <div className="no-video-placeholder">
          <UserAvatar 
            user={user} 
            size="large" 
            showStatus={false} 
          />
        </div>
      )}
      <div className="participant-name">
        {isLocal ? (user?.displayName || user?.username || 'You') : (user?.userName || user?.username || user?.displayName || 'User')}
      </div>
    </div>
  );
};

/**
 * VideoGrid - Clean Simple Layout
 */
const VideoGrid = ({ 
  localStream,
  remoteStreams,
  remoteUsers,
  currentUser,
  isVideoEnabled
}) => {
  console.log('🎬 VideoGrid render:', {
    localVideo: isVideoEnabled,
    localTracks: localStream ? localStream.getTracks().length : 0,
    remoteStreams: remoteStreams.size,
    remoteUsers: remoteUsers.length
  });

  const participants = [];

  // Add local participant when video is enabled
  if (isVideoEnabled && localStream) {
    participants.push(
      <VideoParticipant
        key="local"
        stream={localStream}
        user={currentUser}
        isLocal={true}
        className="local-video"
      />
    );
  }

  // Add remote participants with video
  Array.from(remoteStreams.entries()).forEach(([userId, stream]) => {
    const user = remoteUsers.find(u => u.userId === userId) || { userId, username: `User ${userId}` };
    
    // Only show if they have video tracks
    if (stream && stream.getVideoTracks().length > 0) {
      participants.push(
        <VideoParticipant
          key={userId}
          stream={stream}
          user={user}
          isLocal={false}
          className="remote-video"
        />
      );
    }
  });

  if (participants.length === 0) {
    return (
      <div className="video-grid-empty">
        <p>No video streams active</p>
      </div>
    );
  }

  return (
    <div className={`video-grid participants-${participants.length}`}>
      {participants}
    </div>
  )
}

export default VideoGrid

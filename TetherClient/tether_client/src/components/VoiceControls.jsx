import React from 'react'
import { HiMicrophone, HiVideoCamera, HiVideoCameraSlash, HiArrowRightOnRectangle } from 'react-icons/hi2'
import { HiOutlineMicrophone } from 'react-icons/hi'
import '../styles/VoiceControls.css'

/**
 * VoiceControls - Focused component for voice/video control buttons
 * Single responsibility: Managing mute, video, and leave actions
 */
const VoiceControls = ({ 
  isMuted, 
  isVideoEnabled, 
  isConnected,
  onToggleMute,
  onToggleVideo,
  onLeaveChannel
}) => {
  return (
    <div className="voice-controls">
      <button 
        className={`control-btn ${isMuted ? 'muted' : ''}`}
        onClick={onToggleMute}
        title={isMuted ? 'Unmute' : 'Mute'}
        disabled={!isConnected}
      >
        {isMuted ? <HiOutlineMicrophone /> : <HiMicrophone />}
      </button>
      
      <button 
        className={`control-btn ${isVideoEnabled ? 'video-on' : 'video-off'}`}
        onClick={onToggleVideo}
        title={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
        disabled={!isConnected}
      >
        {isVideoEnabled ? <HiVideoCamera /> : <HiVideoCameraSlash />}
      </button>
      
      <button 
        className="leave-channel-btn"
        onClick={onLeaveChannel}
        title="Leave voice channel"
      >
        <HiArrowRightOnRectangle /> Leave Channel
      </button>
    </div>
  )
}

export default VoiceControls

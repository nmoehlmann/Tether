import React, { useRef, useEffect, useState } from 'react'
import { HiMicrophone } from 'react-icons/hi2'
import '../styles/VoiceParticipant.css'
import UserAvatar from './UserAvatar'

/**
 * VoiceParticipant - Focused component for individual participant display
 * Single responsibility: Rendering a single participant's video/audio
 */
const VoiceParticipant = ({ 
  socketId, // Keep socketId for backward compatibility but it's actually userId now
  stream,
  user,
  isLocal = false,
  isMuted = false,
  isVideoEnabled = false,
  className = ''
}) => {
  const videoRef = useRef(null);
  const [trackMutedState, setTrackMutedState] = useState(null);
  const [videoReady, setVideoReady] = useState(false);
  
  useEffect(() => {
    console.log(`📹 VoiceParticipant useEffect - isLocal: ${isLocal}, hasStream: ${!!stream}, hasVideoRef: ${!!videoRef.current}`);
    if (videoRef.current && stream) {
      console.log(`📹 Setting srcObject for ${isLocal ? 'local' : 'remote'} participant:`, socketId);
      
      // ALWAYS set the stream
      videoRef.current.srcObject = stream;
      videoRef.current.autoplay = true;
      videoRef.current.playsInline = true;
      videoRef.current.muted = isLocal; // Element muted for local only
      
      // Set up video track monitoring for remote streams
      if (!isLocal && stream.getVideoTracks().length > 0) {
        const videoTrack = stream.getVideoTracks()[0];
        console.log(`🎯 Initial remote video track state:`, {
          enabled: videoTrack.enabled,
          muted: videoTrack.muted,
          readyState: videoTrack.readyState
        });
        
        // Update state based on track
        setTrackMutedState(videoTrack.muted);
        
        // Monitor for track state changes with proper cleanup
        let hasTriggeredForceEnable = false;
        let isMonitoringActive = true;
        
        const checkTrackState = () => {
          if (!isMonitoringActive) return;
          
          const currentMuted = videoTrack.muted;
          setTrackMutedState(currentMuted);
          
          console.log(`🔍 Track state check - muted: ${currentMuted}, enabled: ${videoTrack.enabled}`);
          
          // If track becomes unmuted, ensure video is visible and stop monitoring
          if (!currentMuted && videoTrack.enabled) {
            setVideoReady(true);
            console.log('✅ Remote video track is now ready for display!');
            isMonitoringActive = false; // Stop monitoring once successful
            return;
          }
          
          // Check if video element has content (even if track is muted)
          if (videoRef.current && videoRef.current.videoWidth > 0 && !hasTriggeredForceEnable) {
            console.log('🚀 Force-enabling video - has content:', videoRef.current.videoWidth + 'x' + videoRef.current.videoHeight);
            setVideoReady(true);
            hasTriggeredForceEnable = true;
            isMonitoringActive = false; // Stop monitoring once successful
          }
        };
        
        // Check immediately
        checkTrackState();
        
        // Set up periodic monitoring only if still needed
        const interval = setInterval(() => {
          if (isMonitoringActive) {
            checkTrackState();
          } else {
            clearInterval(interval); // Self-cleanup when no longer needed
          }
        }, 500);
        
        // Cleanup on unmount
        return () => {
          isMonitoringActive = false;
          clearInterval(interval);
        };
      }
      
      // Force play
      videoRef.current.play().then(() => {
        console.log(`✅ ${isLocal ? 'Local' : 'Remote'} video started playing successfully`);
        if (isLocal) setVideoReady(true);
        
        // For remote video, add event listeners to detect when content loads
        if (!isLocal) {
          const handleLoadedMetadata = () => {
            if (videoRef.current && videoRef.current.videoWidth > 0) {
              console.log(`🎬 Remote video has dimensions: ${videoRef.current.videoWidth}x${videoRef.current.videoHeight} - setting ready!`);
              setVideoReady(true);
            }
          };
          
          const handleCanPlay = () => {
            if (videoRef.current && videoRef.current.videoWidth > 0) {
              console.log(`🎬 Remote video can play with content - setting ready!`);
              setVideoReady(true);
            }
          };
          
          videoRef.current.addEventListener('loadedmetadata', handleLoadedMetadata);
          videoRef.current.addEventListener('canplay', handleCanPlay);
          videoRef.current.addEventListener('loadeddata', handleCanPlay);
          
          // Cleanup function
          const cleanup = () => {
            if (videoRef.current) {
              videoRef.current.removeEventListener('loadedmetadata', handleLoadedMetadata);
              videoRef.current.removeEventListener('canplay', handleCanPlay);
              videoRef.current.removeEventListener('loadeddata', handleCanPlay);
            }
          };
          
          return cleanup;
        }
        
        // Debug video element state
        setTimeout(() => {
          if (videoRef.current) {
            console.log(`🔍 ${isLocal ? 'Local' : 'Remote'} video dimensions:`, {
              videoWidth: videoRef.current.videoWidth,
              videoHeight: videoRef.current.videoHeight,
              readyState: videoRef.current.readyState
            });
            
            // For remote videos with muted tracks, try refresh if no dimensions
            if (!isLocal && videoRef.current.videoWidth === 0 && videoTrack && videoTrack.muted) {
              console.log('🔧 Remote video has muted track and zero dimensions - attempting refresh');
              
              // Force video element refresh by clearing and resetting srcObject
              const currentSrc = videoRef.current.srcObject;
              videoRef.current.srcObject = null;
              setTimeout(() => {
                if (videoRef.current && currentSrc) {
                  videoRef.current.srcObject = currentSrc;
                  videoRef.current.play().catch(e => console.log('Refresh play error:', e));
                }
              }, 100);
            }
          }
        }, 1000);
      }).catch(e => {
        console.log(`❌ ${isLocal ? 'Local' : 'Remote'} video play error:`, e);
      });
    } else {
      console.log(`⚠️ Missing requirements for ${isLocal ? 'local' : 'remote'} participant:`, {
        hasVideoRef: !!videoRef.current,
        hasStream: !!stream,
        socketId: socketId
      });
      setVideoReady(false);
      setTrackMutedState(null);
    }
  }, [stream, isLocal, socketId]);

  // FORCE REMOTE VIDEO TO ALWAYS SHOW (for debugging)
  const hasVideoTrack = stream && stream.getVideoTracks().length > 0;
  const videoTrack = hasVideoTrack ? stream.getVideoTracks()[0] : null;
  
  // For local: show when track enabled and live
  // For remote: ALWAYS SHOW if we have a video track (ignore all other conditions)
  const hasVideo = isLocal 
    ? (hasVideoTrack && videoTrack.enabled && videoTrack.readyState === 'live')
    : hasVideoTrack; // Remote: just show if track exists
  
  // Debug with forced remote logic
  if (hasVideoTrack) {
    console.log(`🎯 ${isLocal ? 'Local' : 'Remote'} video availability (FORCE REMOTE):`, {
      socketId,
      isLocal,
      hasVideoTrack,
      trackEnabled: videoTrack.enabled,
      trackMuted: videoTrack.muted,
      trackMutedState,
      videoReady,
      hasVideo,
      readyState: videoTrack.readyState,
      decision: isLocal ? `Local: enabled:${videoTrack.enabled} + live:${videoTrack.readyState === 'live'} = show:${hasVideo}` : `Remote: FORCED = show:${hasVideo}`
    });
  }
  
  // Always render video element if we have a video track (let browser handle it)
  const shouldRenderVideo = hasVideoTrack;
  const participantName = isLocal 
    ? (user?.displayName || user?.username || 'You') 
    : (user?.userName || user?.userId || socketId);
  const displayName = String(participantName); // Ensure it's a string

  console.log(`📹 VoiceParticipant render - isLocal: ${isLocal}, hasVideo: ${hasVideo}, shouldRenderVideo: ${shouldRenderVideo}, streamTracks: ${stream ? stream.getVideoTracks().length : 0}`);

  return (
    <div className={`voice-participant ${isLocal ? 'local' : 'remote'} ${className}`}>
      {shouldRenderVideo ? (
        <video
          ref={videoRef}
          autoPlay
          muted={isLocal}
          playsInline
          className="video-element"
          style={{ 
            display: hasVideo ? 'block' : 'none',
            width: '200px',
            height: '150px',
            backgroundColor: 'black',
            border: hasVideo ? '2px solid green' : '2px solid red',
            opacity: 1,
            visibility: 'visible'
          }}
          onLoadedMetadata={() => {
            console.log(`📹 ${isLocal ? 'Local' : 'Remote'} video metadata loaded`);
            if (videoRef.current) {
              console.log(`📐 ${isLocal ? 'Local' : 'Remote'} video dimensions: ${videoRef.current.videoWidth}x${videoRef.current.videoHeight}`);
            }
          }}
          onPlay={() => console.log(`▶️ ${isLocal ? 'Local' : 'Remote'} video started playing`)}
          onPause={() => console.log(`⏸️ ${isLocal ? 'Local' : 'Remote'} video paused`)}
          onError={(e) => console.log(`❌ ${isLocal ? 'Local' : 'Remote'} video error:`, e)}
          onCanPlay={() => {
            console.log(`🎬 ${isLocal ? 'Local' : 'Remote'} video can play`);
            if (videoRef.current) {
              console.log(`📐 ${isLocal ? 'Local' : 'Remote'} video ready dimensions: ${videoRef.current.videoWidth}x${videoRef.current.videoHeight}`);
            }
          }}
          onLoadStart={() => console.log(`🔄 ${isLocal ? 'Local' : 'Remote'} video load start`)}
        />
      ) : null}
      
      {/* Show audio placeholder when no video is active */}
      {!hasVideo && (
        <div className="audio-placeholder">
          <UserAvatar 
            user={user} 
            size="large" 
            showStatus={false} 
          />
        </div>
      )}
      
      <div className="video-overlay">
        <span className="participant-name">{displayName}</span>
        <div className="participant-controls">
          {hasVideo && <span>📹</span>}
          {!isMuted && <span><HiMicrophone /></span>}
        </div>
      </div>
    </div>
  );
};

export default VoiceParticipant;

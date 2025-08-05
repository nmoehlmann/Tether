import React, { useRef, useEffect } from 'react';
import '../styles/VoiceParticipant.css';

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
  
  useEffect(() => {
    console.log(`📹 VoiceParticipant useEffect - isLocal: ${isLocal}, hasStream: ${!!stream}, hasVideoRef: ${!!videoRef.current}`);
    if (videoRef.current && stream) {
      if (isLocal) {
        console.log('📹 Setting srcObject for local participant');
        videoRef.current.srcObject = stream;
      } else {
        console.log('📹 Setting srcObject for REMOTE participant:', socketId);
        console.log('🎯 Remote stream details:', {
          streamId: stream.id,
          audioTracks: stream.getAudioTracks().length,
          videoTracks: stream.getVideoTracks().length,
          tracks: stream.getTracks().map(track => ({
            kind: track.kind,
            enabled: track.enabled,
            muted: track.muted,
            readyState: track.readyState
          }))
        });
        
        // Handle remote video streams with muted tracks
        if (stream.getVideoTracks().length > 0) {
          const videoTrack = stream.getVideoTracks()[0];
          console.log(`🎯 Remote video track state:`, {
            enabled: videoTrack.enabled,
            muted: videoTrack.muted,
            readyState: videoTrack.readyState,
            id: videoTrack.id
          });
          
          // Set stream directly
          videoRef.current.srcObject = stream;
          
          // If video track is muted but live, apply workarounds for display
          if (videoTrack.muted && videoTrack.readyState === 'live') {
            console.log(`🔧 Video track is muted but live - applying display workarounds`);
            
            // Force video element properties - CRUCIAL FOR MUTED TRACK DISPLAY
            videoRef.current.muted = false; // Unmute video element (for visual display)
            videoRef.current.volume = 1.0;   // Set volume to maximum
            
            // Apply CSS overrides to force video visibility
            videoRef.current.style.opacity = '1 !important';
            videoRef.current.style.visibility = 'visible !important';
            videoRef.current.style.display = 'block !important';
            videoRef.current.style.filter = 'none !important';
            videoRef.current.style.transform = 'none !important';
            
            // Force video display when content loads
            const forceVideoDisplay = () => {
              if (videoRef.current && videoRef.current.videoWidth > 0) {
                console.log(`🎬 Video has content - forcing display: ${videoRef.current.videoWidth}x${videoRef.current.videoHeight}`);
                
                // Apply all possible CSS overrides
                videoRef.current.style.opacity = '1';
                videoRef.current.style.visibility = 'visible';
                videoRef.current.style.display = 'block';
                videoRef.current.style.filter = 'brightness(1) contrast(1)';
                videoRef.current.style.transform = 'none';
                videoRef.current.style.backgroundColor = 'transparent';
                
                console.log(`✅ Applied video display fix for muted track`);
              } else {
                console.log(`⚠️ Video element has no content yet - dimensions: ${videoRef.current?.videoWidth || 0}x${videoRef.current?.videoHeight || 0}`);
              }
            };
            
            // Apply the fix on multiple events to catch all cases
            videoRef.current.addEventListener('loadedmetadata', forceVideoDisplay);
            videoRef.current.addEventListener('canplay', forceVideoDisplay);
            videoRef.current.addEventListener('play', forceVideoDisplay);
            videoRef.current.addEventListener('timeupdate', forceVideoDisplay);
            videoRef.current.addEventListener('loadeddata', forceVideoDisplay);
            
            // Apply immediately as well
            setTimeout(forceVideoDisplay, 100);
          }
        } else {
          videoRef.current.srcObject = stream;
        }
      }
      
      // Force play for both local and remote video
      videoRef.current.play().then(() => {
        console.log(`✅ ${isLocal ? 'Local' : 'Remote'} video started playing successfully`);
        
        // Debug video element visibility and dimensions
        if (videoRef.current) {
          const rect = videoRef.current.getBoundingClientRect();
          const computedStyle = window.getComputedStyle(videoRef.current);
          console.log(`🔍 ${isLocal ? 'Local' : 'Remote'} video element debug:`, {
            width: rect.width,
            height: rect.height,
            display: computedStyle.display,
            visibility: computedStyle.visibility,
            opacity: computedStyle.opacity,
            videoWidth: videoRef.current.videoWidth,
            videoHeight: videoRef.current.videoHeight,
            srcObject: !!videoRef.current.srcObject,
            readyState: videoRef.current.readyState,
            networkState: videoRef.current.networkState,
            elementMuted: videoRef.current.muted,
            elementVolume: videoRef.current.volume
          });
        }
      }).catch(e => {
        console.log(`❌ ${isLocal ? 'Local' : 'Remote'} video play error:`, e);
      });
    } else {
      console.log(`⚠️ Missing requirements for ${isLocal ? 'local' : 'remote'} participant:`, {
        hasVideoRef: !!videoRef.current,
        hasStream: !!stream,
        socketId: socketId
      });
    }
  }, [stream, isLocal, socketId]);

  const hasVideo = stream && stream.getVideoTracks().length > 0 && stream.getVideoTracks()[0].enabled;
  
  // Debug video track state
  if (stream && stream.getVideoTracks().length > 0) {
    const videoTrack = stream.getVideoTracks()[0];
    console.log(`🎯 ${isLocal ? 'Local' : 'Remote'} video track debug:`, {
      socketId,
      enabled: videoTrack.enabled,
      muted: videoTrack.muted,
      readyState: videoTrack.readyState,
      kind: videoTrack.kind,
      id: videoTrack.id,
      hasSettings: !!videoTrack.getSettings,
      settings: videoTrack.getSettings ? videoTrack.getSettings() : 'N/A'
    });
  }
  
  // For remote participants, always render video element (but hide if no video)
  // For local participants, only render video element when hasVideo is true
  const shouldRenderVideo = isLocal ? hasVideo : true;
  const participantName = isLocal ? 'You' : (user?.userName || user?.userId || socketId);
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
            display: (stream && stream.getVideoTracks().length > 0) ? 'block' : 'none',
            width: '200px',
            height: '150px',
            backgroundColor: 'black',
            border: hasVideo ? '2px solid green' : '2px solid red',
            // Force visibility for muted remote video tracks
            opacity: 1,
            visibility: 'visible'
          }}
          onLoadedMetadata={() => console.log(`📹 ${isLocal ? 'Local' : 'Remote'} video metadata loaded`)}
          onPlay={() => console.log(`▶️ ${isLocal ? 'Local' : 'Remote'} video started playing`)}
          onPause={() => console.log(`⏸️ ${isLocal ? 'Local' : 'Remote'} video paused`)}
          onError={(e) => console.log(`❌ ${isLocal ? 'Local' : 'Remote'} video error:`, e)}
          onCanPlay={() => console.log(`🎬 ${isLocal ? 'Local' : 'Remote'} video can play`)}
          onLoadStart={() => console.log(`🔄 ${isLocal ? 'Local' : 'Remote'} video load start`)}
        />
      ) : null}
      
      {/* Show audio placeholder when no video is active */}
      {!hasVideo && (
        <div className="audio-placeholder">
          <div className="participant-avatar">
            {displayName.charAt(0).toUpperCase()}
          </div>
        </div>
      )}
      
      <div className="video-overlay">
        <span className="participant-name">{displayName}</span>
        <div className="participant-controls">
          {hasVideo && <span>📹</span>}
          {!isMuted && <span>🎤</span>}
        </div>
      </div>
    </div>
  );
};

export default VoiceParticipant;

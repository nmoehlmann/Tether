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
      }
      
      // Force unmute video tracks for remote participants
      if (!isLocal && stream.getVideoTracks().length > 0) {
        console.log(`🔧 Processing remote video stream for: ${socketId}`);
        
        // Try to clone the stream to get an unmuted version
        const videoTrack = stream.getVideoTracks()[0];
        console.log(`� Original video track state:`, {
          enabled: videoTrack.enabled,
          muted: videoTrack.muted,
          readyState: videoTrack.readyState,
          id: videoTrack.id
        });
        
        // Try creating a new stream with cloned tracks
        if (videoTrack.muted && videoTrack.readyState === 'live') {
          try {
            const clonedTrack = videoTrack.clone();
            const newStream = new MediaStream();
            
            // Add audio tracks if they exist
            stream.getAudioTracks().forEach(track => {
              newStream.addTrack(track);
            });
            
            // Add the cloned video track
            newStream.addTrack(clonedTrack);
            
            console.log(`� Created new stream with cloned video track:`, {
              audioTracks: newStream.getAudioTracks().length,
              videoTracks: newStream.getVideoTracks().length,
              videoTrackMuted: clonedTrack.muted
            });
            
            // Use the new stream instead
            videoRef.current.srcObject = newStream;
            console.log(`✅ Applied cloned stream to remote video element`);
          } catch (cloneError) {
            console.log(`⚠️ Could not clone video track, using original:`, cloneError);
            videoRef.current.srcObject = stream;
          }
        } else {
          videoRef.current.srcObject = stream;
        }
      } else {
        videoRef.current.srcObject = stream;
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
            networkState: videoRef.current.networkState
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
            border: hasVideo ? '2px solid green' : '2px solid red'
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

import Peer from 'simple-peer'

/**
 * Clean Simple-Peer WebRTC Service
 * Based on proven simple-peer patterns from the documentation
 */
class WebRTCSignalingService {
  constructor() {
    this.ws = null
    this.peers = new Map() // userId -> Peer instance
    this.localStream = null
    this.currentRoomId = null
    this.connectionState = false
    this.currentUserId = null
    this.currentUserName = null
    
    // Simple state tracking
    this.isMuted = false
    this.isVideoEnabled = false
    
    // Event handlers
    this.onConnectionStateChanged = null
    this.onLocalStreamReady = null
    this.onRemoteStreamAdded = null
    this.onRemoteStreamRemoved = null
    this.onUserJoined = null
    this.onUserLeft = null
    this.onExistingUsers = null
  }

  /**
   * Connect to WebRTC signaling server
   */
  async connect() {
    if (this.ws && this.connectionState) return;

    const webRTCServerUrl = this.getWebRTCServerUrl();
    console.log('Connecting to WebRTC server:', webRTCServerUrl);
    await this.connectToServer(webRTCServerUrl);
  }

  /**
   * Get WebRTC server URL
   */
  getWebRTCServerUrl() {
    // If environment variable is set (for local development), use it
    if (process.env.REACT_APP_WEBRTC_SERVER_URL) {
      return process.env.REACT_APP_WEBRTC_SERVER_URL.replace('https:', 'wss:');
    }
    
    // Otherwise, use dynamic detection for production
    const hostname = window.location.hostname;
    const protocol = 'wss:';
    const port = 8090;
    
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return `${protocol}//localhost:${port}`;
    }
    
    return `${protocol}//${hostname}:${port}`;
  }

  /**
   * Connect to server via WebSocket
   */
  async connectToServer(serverUrl) {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(serverUrl);

        const connectTimeout = setTimeout(() => {
          if (this.ws) {
            this.ws.close();
            this.ws = null;
          }
          reject(new Error('Connection timeout'));
        }, 15000);

        this.ws.onopen = () => {
          clearTimeout(connectTimeout);
          console.log('Connected to WebRTC server');
          this.connectionState = true;
          if (this.onConnectionStateChanged) this.onConnectionStateChanged('connected');
          resolve();
        };

        this.ws.onerror = (error) => {
          clearTimeout(connectTimeout);
          console.error('WebSocket error:', error);
          if (this.ws) {
            this.ws.close();
            this.ws = null;
          }
          reject(error);
        };

        this.ws.onclose = () => {
          console.log('Disconnected from WebRTC server');
          this.connectionState = false;
          this.cleanup();
          if (this.onConnectionStateChanged) this.onConnectionStateChanged('disconnected');
        };

        this.ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            this.handleServerMessage(message);
          } catch (error) {
            console.error('Error parsing server message:', error);
          }
        };

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Handle server messages
   */
  handleServerMessage(message) {
    const { type } = message;

    switch (type) {
      case 'connected':
        console.log('Server connection confirmed');
        break;

      case 'existing-users':
        console.log('Existing users:', message.users);
        // Create peer connections to existing users (we are initiator)
        message.users.forEach(user => this.createPeerConnection(user.userId, true));
        if (this.onExistingUsers) this.onExistingUsers(message.users);
        break;

      case 'user-joined':
        console.log('User joined:', message.userName || message.userId);
        // Create peer connection for new user (they will be initiator)
        this.createPeerConnection(message.userId, false);
        if (this.onUserJoined) this.onUserJoined(message);
        break;

      case 'user-left':
        console.log('User left:', message.userName || message.userId);
        this.removePeerConnection(message.userId);
        if (this.onUserLeft) this.onUserLeft(message);
        break;

      case 'webrtc-signal':
        console.log('Received signal from:', message.fromUserId);
        const peer = this.peers.get(message.fromUserId);
        if (peer && !peer.destroyed) {
          peer.signal(message.signalData);
        }
        break;

      case 'error':
        console.error('Server error:', message.error);
        break;

      default:
        console.warn('Unknown message type:', type);
    }
  }

  /**
   * Send message to server
   */
  sendMessage(message) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.error('WebSocket not connected');
    }
  }

  /**
   * Join voice channel
   */
  async joinVoiceChannel(channelId, userId, userName = null) {
    if (!this.connectionState) {
      await this.connect();
    }

    this.currentUserId = userId;
    this.currentUserName = userName || `User ${userId}`;

    // Get initial media stream (audio only by default - following simple-peer dynamic pattern)
    try {
      await this.getUserMedia(false, true); // video=false, audio=true
      
      console.log('Joining voice channel:', channelId);
      
      this.sendMessage({
        type: 'join-room',
        roomId: channelId,
        userId: userId,
        userName: this.currentUserName
      });
      
      this.currentRoomId = channelId;
      
    } catch (error) {
      console.error('Failed to get user media:', error);
      throw new Error('Could not access microphone');
    }
  }

  /**
   * Leave voice channel
   */
  leaveVoiceChannel() {
    if (!this.currentRoomId) return;

    console.log('Leaving voice channel');
    this.sendMessage({ type: 'leave-room' });
    
    this.cleanup();
    this.currentRoomId = null;
  }

  /**
   * Create peer connection - PROPER SIMPLE-PEER DYNAMIC PATTERN
   */
  createPeerConnection(userId, initiator) {
    console.log(`Creating peer connection with ${userId}, initiator: ${initiator}`);
    
    // Create peer WITHOUT stream initially (for dynamic video pattern)
    const peer = new Peer({
      initiator: initiator,
      // Don't pass stream here - will add it dynamically
      trickle: true,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      }
    });

    // Add current stream if we have one (for users joining after video is enabled)
    if (this.localStream) {
      try {
        peer.addStream(this.localStream);
        console.log('Added existing stream to new peer:', userId);
      } catch (error) {
        console.error('Error adding existing stream to new peer:', error);
      }
    }

    // Handle signaling
    peer.on('signal', (data) => {
      console.log('Sending signal to:', userId);
      this.sendMessage({
        type: 'webrtc-signal',
        targetUserId: userId,
        signalData: data
      });
    });

    // Handle remote stream
    peer.on('stream', (stream) => {
      console.log('Received remote stream from:', userId);
      console.log('Stream tracks:', {
        audio: stream.getAudioTracks().length,
        video: stream.getVideoTracks().length
      });
      
      // Create audio element for audio-only streams
      if (stream.getAudioTracks().length > 0 && stream.getVideoTracks().length === 0) {
        this.createAudioElement(userId, stream);
      }
      
      // Notify UI about remote stream
      if (this.onRemoteStreamAdded) {
        this.onRemoteStreamAdded(userId, stream);
      }
    });

    // Handle connection events
    peer.on('connect', () => {
      console.log('Peer connected:', userId);
    });

    peer.on('close', () => {
      console.log('Peer closed:', userId);
      this.removePeerConnection(userId);
    });

    peer.on('error', (err) => {
      console.error('Peer error:', err);
      this.removePeerConnection(userId);
    });

    this.peers.set(userId, peer);
  }

  /**
   * Remove peer connection
   */
  removePeerConnection(userId) {
    const peer = this.peers.get(userId);
    if (peer) {
      console.log('Removing peer:', userId);
      
      if (!peer.destroyed) {
        peer.destroy();
      }
      
      this.peers.delete(userId);
      
      // Remove audio element
      const audioElement = document.getElementById(`voice-${userId}`);
      if (audioElement) {
        audioElement.remove();
      }
      
      if (this.onRemoteStreamRemoved) {
        this.onRemoteStreamRemoved(userId);
      }
    }
  }

  /**
   * Create audio element for audio-only streams
   */
  createAudioElement(userId, stream) {
    // Remove existing audio element
    const existingAudio = document.getElementById(`voice-${userId}`);
    if (existingAudio) {
      existingAudio.remove();
    }

    // Create new audio element
    const audio = document.createElement('audio');
    audio.id = `voice-${userId}`;
    audio.srcObject = stream;
    audio.autoplay = true;
    audio.style.display = 'none';
    
    document.body.appendChild(audio);
    console.log('Created audio element for:', userId);
  }

  /**
   * Get user media - PROPER TRACK STOPPING
   */
  async getUserMedia(video = false, audio = true) {
    try {
      // Stop existing tracks FIRST
      if (this.localStream) {
        this.localStream.getTracks().forEach(track => {
          track.stop(); // Actually stop camera/microphone hardware
          console.log('Stopped existing track:', track.kind, track.label);
        });
      }

      console.log('Getting media - Video:', video, 'Audio:', audio);
      
      const constraints = {
        audio: audio,
        video: video ? {
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } : false
      };

      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      
      console.log('Got media stream:', {
        audio: this.localStream.getAudioTracks().length,
        video: this.localStream.getVideoTracks().length
      });

      // Apply mute state to audio
      this.localStream.getAudioTracks().forEach(track => {
        track.enabled = !this.isMuted;
      });

      // Notify about local stream
      if (this.onLocalStreamReady) {
        this.onLocalStreamReady(this.localStream);
      }

      return this.localStream;
    } catch (error) {
      console.error('Error getting user media:', error);
      throw error;
    }
  }

  /**
   * Toggle mute
   */
  toggleMute() {
    if (!this.localStream) return false;
    
    this.isMuted = !this.isMuted;
    
    this.localStream.getAudioTracks().forEach(track => {
      track.enabled = !this.isMuted;
    });
    
    console.log('Muted:', this.isMuted);
    return !this.isMuted; // Return enabled state
  }

  /**
   * Toggle video - PROPER SIMPLE-PEER DYNAMIC PATTERN
   */
  async toggleVideo() {
    try {
      this.isVideoEnabled = !this.isVideoEnabled;
      console.log('Toggling video to:', this.isVideoEnabled);

      if (this.isVideoEnabled) {
        // Enable video: Get video stream and add to existing peers
        await this.addVideoToPeers();
      } else {
        // Disable video: Remove video tracks from existing peers
        await this.removeVideoFromPeers();
      }
      
      return this.isVideoEnabled;
    } catch (error) {
      console.error('Error toggling video:', error);
      // Revert state on error
      this.isVideoEnabled = !this.isVideoEnabled;
      return this.isVideoEnabled;
    }
  }

  /**
   * Add video to existing peer connections - SIMPLE-PEER addStream()
   */
  async addVideoToPeers() {
    try {
      // Get new stream with video + audio (always request audio=true)
      const videoStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: true  // Always request audio, we'll apply mute state after
      });

      // Apply current mute state to the audio tracks
      videoStream.getAudioTracks().forEach(track => {
        track.enabled = !this.isMuted;
        console.log('Applied mute state to video stream audio:', track.enabled);
      });

      console.log('Got video stream, adding to peers');

      // Add video stream to all existing peer connections
      for (const [userId, peer] of this.peers) {
        if (peer.destroyed) continue;

        try {
          // Use simple-peer's addStream method - this triggers automatic renegotiation
          peer.addStream(videoStream);
          console.log('Added video stream to peer:', userId);
        } catch (error) {
          console.error('Error adding video to peer:', userId, error);
        }
      }

      // Update local stream - STOP OLD TRACKS FIRST
      if (this.localStream) {
        this.localStream.getTracks().forEach(track => {
          track.stop(); // Actually stop the camera/microphone
          console.log('Stopped track:', track.kind, track.label);
        });
      }
      this.localStream = videoStream;

      // Notify about local stream
      if (this.onLocalStreamReady) {
        this.onLocalStreamReady(this.localStream);
      }

    } catch (error) {
      console.error('Error getting video stream:', error);
      throw error;
    }
  }

  /**
   * Remove video from existing peer connections - PROPER STREAM STOPPING
   */
  async removeVideoFromPeers() {
    try {
      console.log('Stopping video stream and switching to audio-only');

      // IMPORTANT: Stop all video tracks in current stream
      if (this.localStream) {
        this.localStream.getVideoTracks().forEach(track => {
          track.stop(); // Actually stop the camera
          console.log('Stopped video track:', track.label);
        });
      }

      // Get NEW audio-only stream (fresh microphone access)
      // IMPORTANT: Always request audio=true, then apply mute state after
      const audioStream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: true  // Always request audio, we'll mute it if needed
      });

      // Apply current mute state to the new audio stream
      audioStream.getAudioTracks().forEach(track => {
        track.enabled = !this.isMuted;
        console.log('Applied mute state to audio track:', track.enabled);
      });

      console.log('Got new audio-only stream, updating peers');

      // Update all peer connections
      for (const [userId, peer] of this.peers) {
        if (peer.destroyed) continue;

        try {
          // Remove current stream (which had video)
          if (this.localStream) {
            peer.removeStream(this.localStream);
            console.log('Removed video stream from peer:', userId);
          }
          
          // Add new audio-only stream
          peer.addStream(audioStream);
          console.log('Added audio-only stream to peer:', userId);
        } catch (error) {
          console.error('Error updating stream for peer:', userId, error);
        }
      }

      // Update local stream reference
      this.localStream = audioStream;

      // Notify UI about the new local stream
      if (this.onLocalStreamReady) {
        this.onLocalStreamReady(this.localStream);
      }

      console.log('Video camera stopped, switched to audio-only mode');

    } catch (error) {
      console.error('Error stopping video stream:', error);
      throw error;
    }
  }

  /**
   * Status methods
   */
  isConnected() {
    return this.connectionState;
  }

  isInVoiceChannel() {
    return this.currentRoomId !== null;
  }

  isMicMuted() {
    return this.isMuted;
  }

  isVideoOn() {
    return this.isVideoEnabled;
  }

  /**
   * Cleanup - PROPER STREAM STOPPING
   */
  cleanup() {
    // Stop local stream - IMPORTANT: Actually stop camera/microphone
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        track.stop(); // This actually stops the camera/microphone hardware
        console.log('Cleanup: Stopped track:', track.kind, track.label);
      });
      this.localStream = null;
    }

    // Close all peer connections
    this.peers.forEach((peer, userId) => {
      if (!peer.destroyed) {
        peer.destroy();
      }
      
      // Remove audio elements
      const audioElement = document.getElementById(`voice-${userId}`);
      if (audioElement) {
        audioElement.remove();
      }
    });
    
    this.peers.clear();
  }

  /**
   * Disconnect
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    this.cleanup();
    this.connectionState = false;
    this.currentRoomId = null;
    
    if (this.onConnectionStateChanged) {
      this.onConnectionStateChanged('disconnected');
    }
  }
}

// Export singleton instance
const webRTCSignalingService = new WebRTCSignalingService();
export default webRTCSignalingService;

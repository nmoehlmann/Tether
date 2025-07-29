/**
 * WebRTC Service for handling peer-to-peer audio and video connections
 */
class WebRTCService {
  constructor() {
    this.peerConnections = new Map(); // userId -> RTCPeerConnection
    this.localStream = null;
    this.isAudioEnabled = true;
    this.isVideoEnabled = false;
    this.configuration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ]
    };
    
    // Event handlers
    this.onRemoteStreamAdded = null;
    this.onRemoteStreamRemoved = null;
    this.onConnectionStateChanged = null;
  }

  /**
   * Initialize local media stream (audio and optionally video)
   */
  async initializeMedia(includeVideo = false) {
    try {
      const constraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: includeVideo ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 }
        } : false
      };

      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      this.isVideoEnabled = includeVideo;
      console.log('Local media stream initialized');
      return this.localStream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      throw error;
    }
  }

  /**
   * Stop local media stream
   */
  stopMedia() {
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        track.stop();
      });
      this.localStream = null;
      console.log('Local media stream stopped');
    }
  }

  /**
   * Create a new peer connection for a user
   */
  async createPeerConnection(userId, isInitiator = false) {
    if (!userId || userId === 'undefined') {
      throw new Error('Invalid userId provided to createPeerConnection');
    }
    
    // Remove existing connection first to avoid conflicts
    if (this.peerConnections.has(userId)) {
      console.log(`Removing existing peer connection for user ${userId}`);
      this.removePeerConnection(userId);
    }

    console.log(`Creating new peer connection for user ${userId} (initiator: ${isInitiator})`);
    const peerConnection = new RTCPeerConnection(this.configuration);
    this.peerConnections.set(userId, peerConnection);

    // Add local stream tracks if available
    if (this.localStream) {
      console.log(`Adding ${this.localStream.getTracks().length} tracks to peer connection for user ${userId}`);
      this.localStream.getTracks().forEach(track => {
        console.log(`Adding ${track.kind} track to peer connection for user ${userId}`);
        peerConnection.addTrack(track, this.localStream);
      });
    } else {
      console.warn(`No local stream available when creating peer connection for user ${userId}`);
    }

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      console.log(`Received remote stream from user ${userId}`);
      const [remoteStream] = event.streams;
      if (this.onRemoteStreamAdded) {
        this.onRemoteStreamAdded(userId, remoteStream);
      }
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate && this.onIceCandidateGenerated) {
        console.log(`Generated ICE candidate for user ${userId}`);
        this.onIceCandidateGenerated(userId, event.candidate);
      }
    };

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      console.log(`Connection state for user ${userId}: ${peerConnection.connectionState}`);
      if (this.onConnectionStateChanged) {
        this.onConnectionStateChanged(userId, peerConnection.connectionState);
      }

      // Clean up failed connections
      if (peerConnection.connectionState === 'failed' || 
          peerConnection.connectionState === 'disconnected') {
        console.log(`Cleaning up failed/disconnected peer connection for user ${userId}`);
        this.removePeerConnection(userId);
      }
    };

    // Handle ICE connection state changes
    peerConnection.oniceconnectionstatechange = () => {
      console.log(`ICE connection state for user ${userId}: ${peerConnection.iceConnectionState}`);
    };

    console.log(`Successfully created peer connection for user ${userId}`);
    return peerConnection;
  }

  /**
   * Create and send an offer to another user
   */
  async createOffer(userId) {
    if (!userId || userId === 'undefined') {
      throw new Error('Invalid userId provided to createOffer');
    }
    
    if (!this.localStream) {
      throw new Error('No local stream available for creating offer');
    }
    
    const peerConnection = await this.createPeerConnection(userId, true);
    
    try {
      const offer = await peerConnection.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: this.isVideoEnabled
      });
      
      await peerConnection.setLocalDescription(offer);
      console.log(`Created offer for user ${userId}`);
      return offer;
    } catch (error) {
      console.error(`Error creating offer for user ${userId}:`, error);
      // Clean up failed connection
      this.removePeerConnection(userId);
      throw error;
    }
  }

  /**
   * Handle incoming offer and create answer
   */
  async handleOffer(userId, offer) {
    if (!userId || userId === 'undefined') {
      throw new Error('Invalid userId provided to handleOffer');
    }
    
    console.log(`Handling offer from user ${userId}`);
    
    // Check if we already have a peer connection for this user
    let peerConnection = this.peerConnections.get(userId);
    
    if (peerConnection && peerConnection.connectionState === 'closed') {
      console.log(`Removing closed peer connection for user ${userId}`);
      this.removePeerConnection(userId);
      peerConnection = null;
    }
    
    // Create new peer connection if needed
    if (!peerConnection) {
      peerConnection = await this.createPeerConnection(userId, false);
    }
    
    try {
      // Check connection state before proceeding
      if (peerConnection.connectionState === 'closed') {
        throw new Error(`Peer connection for user ${userId} is closed`);
      }
      
      console.log(`Setting remote description for user ${userId}`);
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      
      console.log(`Creating answer for user ${userId}`);
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);
      
      console.log(`Successfully created answer for user ${userId}`);
      return answer;
    } catch (error) {
      console.error(`Error handling offer from user ${userId}:`, error);
      // Clean up failed connection
      this.removePeerConnection(userId);
      throw error;
    }
  }

  /**
   * Handle incoming answer
   */
  async handleAnswer(userId, answer) {
    const peerConnection = this.peerConnections.get(userId);
    
    if (!peerConnection) {
      console.error(`No peer connection found for user ${userId}`);
      return;
    }

    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      console.log(`Set remote description for user ${userId}`);
    } catch (error) {
      console.error(`Error handling answer from user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Handle incoming ICE candidate
   */
  async handleIceCandidate(userId, candidate) {
    const peerConnection = this.peerConnections.get(userId);
    
    if (!peerConnection) {
      console.error(`No peer connection found for user ${userId}`);
      return;
    }

    try {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      console.log(`Added ICE candidate for user ${userId}`);
    } catch (error) {
      console.error(`Error adding ICE candidate for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Remove peer connection for a user
   */
  removePeerConnection(userId) {
    const peerConnection = this.peerConnections.get(userId);
    
    if (peerConnection) {
      try {
        // Only close if not already closed
        if (peerConnection.connectionState !== 'closed') {
          peerConnection.close();
        }
      } catch (error) {
        console.warn(`Error closing peer connection for user ${userId}:`, error);
      }
      
      this.peerConnections.delete(userId);
      
      if (this.onRemoteStreamRemoved) {
        this.onRemoteStreamRemoved(userId);
      }
      
      console.log(`Removed peer connection for user ${userId}`);
    } else {
      console.log(`No peer connection found to remove for user ${userId}`);
    }
  }

  /**
   * Remove all peer connections
   */
  removeAllPeerConnections() {
    this.peerConnections.forEach((peerConnection, userId) => {
      this.removePeerConnection(userId);
    });
    this.peerConnections.clear();
  }

  /**
   * Toggle audio on/off
   */
  toggleAudio() {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        this.isAudioEnabled = audioTrack.enabled;
        console.log(`Audio ${this.isAudioEnabled ? 'enabled' : 'disabled'}`);
      }
    }
    return this.isAudioEnabled;
  }

  /**
   * Toggle video on/off
   */
  toggleVideo() {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        this.isVideoEnabled = videoTrack.enabled;
        console.log(`Video ${this.isVideoEnabled ? 'enabled' : 'disabled'}`);
      }
    }
    return this.isVideoEnabled;
  }

  /**
   * Get current audio state
   */
  getAudioState() {
    return this.isAudioEnabled;
  }

  /**
   * Get current video state
   */
  getVideoState() {
    return this.isVideoEnabled;
  }

  /**
   * Get local stream
   */
  getLocalStream() {
    return this.localStream;
  }

  /**
   * Get all active peer connections
   */
  getActivePeerConnections() {
    return Array.from(this.peerConnections.keys());
  }

  /**
   * Set event handlers
   */
  setEventHandlers({
    onRemoteStreamAdded,
    onRemoteStreamRemoved,
    onConnectionStateChanged,
    onIceCandidateGenerated
  }) {
    this.onRemoteStreamAdded = onRemoteStreamAdded;
    this.onRemoteStreamRemoved = onRemoteStreamRemoved;
    this.onConnectionStateChanged = onConnectionStateChanged;
    this.onIceCandidateGenerated = onIceCandidateGenerated;
  }
}

export { WebRTCService };
export default WebRTCService;

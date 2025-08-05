import { useState, useEffect, useCallback, useRef } from 'react'
import webRTCSignalingService from '../services/WebRTCSignalingService'

/**
 * Custom hook for managing voice channel state
 * Uses PURE SignalR for voice state management (no WebRTC dependency for state)
 * WebRTC is only used for actual media streams
 */
const useVoiceState = (currentUser, selectedServer, signalRService) => {
  const [voiceChannelUsers, setVoiceChannelUsers] = useState(new Map())
  const [currentVoiceChannel, setCurrentVoiceChannel] = useState(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [connectionError, setConnectionError] = useState(null)
  
  // Use ref to store current channel for event handlers
  const currentChannelRef = useRef(null)

  console.log('🎤 [VOICE-STATE] Hook initialized with:', {
    currentUser: currentUser?.username,
    selectedServer,
    signalRConnected: !!signalRService
  })

  // Initialize WebRTC service event handlers
  useEffect(() => {
    if (!webRTCSignalingService) return;

    console.log('👥 [VOICE-STATE] Setting up event handlers for user:', currentUser?.id)

    // Handle user joining voice channel
    webRTCSignalingService.onUserJoined = (userData) => {
      console.log('👥 [VOICE-STATE] onUserJoined called with:', userData)
      console.log('👥 [VOICE-STATE] Current user ID:', currentUser?.id)
      console.log('👥 [VOICE-STATE] Joined user ID:', userData.userId)
      console.log('👥 [VOICE-STATE] Room ID:', userData.roomId)
      
      // Extract channel ID from roomId (format: "voice-{channelId}")
      const channelId = userData.roomId?.replace('voice-', '')
      console.log(`👥 [VOICE-STATE] Extracted channel ID: ${channelId} from roomId: ${userData.roomId}`)
      
      setVoiceChannelUsers(prev => {
        const newMap = new Map(prev)
        const userEntry = {
          ...userData,
          channelId: channelId,
          voiceChannelId: channelId,
          joinedAt: new Date(),
          isMuted: userData.isMuted || false
        }
        console.log('👥 [VOICE-STATE] Adding user entry:', userEntry)
        newMap.set(userData.userId, userEntry)
        console.log('👥 [VOICE-STATE] Updated voice channel users (AFTER JOIN):', Array.from(newMap.values()))
        return newMap
      })
    }

    // Handle user leaving voice channel
    webRTCSignalingService.onUserLeft = (userData) => {
      console.log('🎤 User left voice:', userData)
      setVoiceChannelUsers(prev => {
        const newMap = new Map(prev)
        newMap.delete(userData.userId)
        console.log('🎤 Updated voice channel users after user left:', Array.from(newMap.values()))
        return newMap
      })
    }

    // Handle existing users when joining
    webRTCSignalingService.onExistingUsers = (users) => {
      console.log('🎤 Existing voice users:', users)
      
      // Get current channel ID from the ref (set when joining)
      const currentChannelId = currentChannelRef.current
      
      const userMap = new Map()
      users.forEach(user => {
        userMap.set(user.userId, {
          ...user,
          channelId: currentChannelId,
          voiceChannelId: currentChannelId,
          joinedAt: new Date(user.joinedAt || Date.now())
        })
      })
      setVoiceChannelUsers(prev => {
        // Merge with existing users, but prioritize the new room data
        const newMap = new Map(prev)
        userMap.forEach((user, userId) => {
          newMap.set(userId, user)
        })
        return newMap
      })
    }

    // Handle connection state changes
    webRTCSignalingService.onConnectionStateChanged = (state) => {
      console.log('🔗 WebRTC connection state:', state);
      if (state === 'connected') {
        setIsConnecting(false);
        setConnectionError(null);
      } else if (state === 'disconnected') {
        setCurrentVoiceChannel(null);
        setVoiceChannelUsers(new Map());
        setIsConnecting(false);
      } else if (state === 'error') {
        setIsConnecting(false);
        setConnectionError('Failed to connect to voice server');
      }
    };

    // Cleanup function
    return () => {
      console.log('👥 [VOICE-STATE] Cleaning up event handlers')
      webRTCSignalingService.onUserJoined = null;
      webRTCSignalingService.onUserLeft = null;
      webRTCSignalingService.onExistingUsers = null;
      webRTCSignalingService.onConnectionStateChanged = null;
    };
  }, [currentUser?.id]); // Add currentUser.id to dependency array

  // Set up SignalR event listeners for passive voice channel monitoring
  useEffect(() => {
    if (!signalRService) return;

    const handleVoiceChannelStateChanged = (data) => {
      console.log('📡 [VOICE-STATE] SignalR voice channel state changed:', data);
      
      // Only process if this is for the current server
      if (data.ServerId !== selectedServer || selectedServer === 'home') return;
      
      // Update voice channel users for passive monitoring (non-participants can see who's in voice)
      if (data.Action === 'join') {
        console.log(`📡 User ${data.UserDetails.Username} joined voice channel ${data.VoiceChannelId}`);
        
        setVoiceChannelUsers(prev => {
          const newMap = new Map(prev);
          newMap.set(data.UserId, {
            userId: data.UserId,
            userName: data.UserDetails.Username,
            displayName: data.UserDetails.Name,
            username: data.UserDetails.Username,
            channelId: data.VoiceChannelId,
            voiceChannelId: data.VoiceChannelId,
            joinedAt: new Date(data.Timestamp),
            socketId: `signalr-${data.UserId}`, // Different from WebRTC socketId
            source: 'signalr' // Mark as coming from SignalR for debugging
          });
          return newMap;
        });
      } else if (data.Action === 'leave') {
        console.log(`📡 User ${data.UserDetails.Username} left voice channel ${data.VoiceChannelId}`);
        
        setVoiceChannelUsers(prev => {
          const newMap = new Map(prev);
          newMap.delete(data.UserId);
          return newMap;
        });
      }
    };

    // Subscribe to SignalR voice channel updates
    if (signalRService.connection?.getConnection) {
      const connection = signalRService.connection.getConnection();
      if (connection) {
        connection.on('VoiceChannelStateChanged', handleVoiceChannelStateChanged);
        console.log('📡 [VOICE-STATE] Subscribed to SignalR VoiceChannelStateChanged events');
      }
    }

    // Subscribe to server voice updates when server changes
    if (selectedServer && selectedServer !== 'home') {
      signalRService.joinServerForVoiceUpdates(selectedServer)
        .then(() => {
          console.log(`📡 [VOICE-STATE] Subscribed to voice updates for server ${selectedServer}`);
        })
        .catch(error => {
          console.error('❌ Failed to subscribe to server voice updates:', error);
        });
    }

    // Cleanup function
    return () => {
      if (signalRService.connection?.getConnection) {
        const connection = signalRService.connection.getConnection();
        if (connection) {
          connection.off('VoiceChannelStateChanged', handleVoiceChannelStateChanged);
          console.log('📡 [VOICE-STATE] Unsubscribed from SignalR VoiceChannelStateChanged events');
        }
      }
      
      // Unsubscribe from server voice updates
      if (selectedServer && selectedServer !== 'home') {
        signalRService.leaveServerForVoiceUpdates(selectedServer)
          .catch(error => {
            console.error('❌ Failed to unsubscribe from server voice updates:', error);
          });
      }
    };
  }, [signalRService, selectedServer]);

  // Setup SignalR event listeners for voice channel broadcasting
  useEffect(() => {
    if (!signalRService) return;

    // Listen for voice channel state changes from SignalR broadcasting
    const handleVoiceChannelStateChanged = (data) => {
      console.log('📡 SignalR VoiceChannelStateChanged received:', data);
      
      // Update voice channel users for ALL voice channels, not just current one
      // This enables passive monitoring of all voice channels in the server
      if (data.Action === 'join') {
        setVoiceChannelUsers(prev => {
          const newMap = new Map(prev);
          newMap.set(data.UserId, {
            userId: data.UserId,
            userName: data.UserDetails?.Username || data.UserDetails?.Name,
            displayName: data.UserDetails?.Name,
            username: data.UserDetails?.Username,
            channelId: data.VoiceChannelId,
            voiceChannelId: data.VoiceChannelId,
            joinedAt: new Date(data.Timestamp),
            socketId: `signalr-${data.UserId}` // Distinguish from WebRTC events
          });
          console.log(`📡 Added user ${data.UserId} to voice channel ${data.VoiceChannelId} via SignalR`);
          return newMap;
        });
      } else if (data.Action === 'leave') {
        setVoiceChannelUsers(prev => {
          const newMap = new Map(prev);
          newMap.delete(data.UserId);
          console.log(`📡 Removed user ${data.UserId} from voice channel ${data.VoiceChannelId} via SignalR`);
          return newMap;
        });
      }
    };

    // Subscribe to voice channel state changes
    signalRService.setVoiceChannelStateChangedHandler(handleVoiceChannelStateChanged);

    // Subscribe to voice updates for the current server
    if (selectedServer && selectedServer !== 'home') {
      signalRService.joinServerForVoiceUpdates(selectedServer)
        .then(() => {
          console.log(`📡 Subscribed to voice updates for server ${selectedServer}`);
        })
        .catch(error => {
          console.warn(`⚠️ Failed to subscribe to voice updates for server ${selectedServer}:`, error);
        });
    }

    // Cleanup function
    return () => {
      console.log('📡 Cleaning up SignalR voice event handlers');
      signalRService.setVoiceChannelStateChangedHandler(null);
      
      if (selectedServer && selectedServer !== 'home') {
        signalRService.leaveServerForVoiceUpdates(selectedServer)
          .catch(error => {
            console.warn(`⚠️ Failed to unsubscribe from voice updates for server ${selectedServer}:`, error);
          });
      }
    };
  }, [signalRService, selectedServer]);

  // Join voice channel
  const joinVoiceChannel = useCallback(async (channelId, channelName) => {
    if (!currentUser || isConnecting) return false;

    try {
      setIsConnecting(true);
      setConnectionError(null);
      
      console.log(`🎤 Joining voice channel: ${channelName} (${channelId})`);
      
      await webRTCSignalingService.joinVoiceChannel(
        `voice-${channelId}`, 
        currentUser.id, 
        currentUser.username
      );
      
      setCurrentVoiceChannel({ id: channelId, name: channelName });
      
      // Broadcast voice channel join to all server members via SignalR
      if (broadcastService && selectedServer && selectedServer !== 'home') {
        try {
          await broadcastService.broadcastUserJoinedVoice(
            channelId, 
            currentUser.id, 
            selectedServer
          );
          console.log('✅ Voice channel join broadcasted successfully');
        } catch (error) {
          console.warn('⚠️ Failed to broadcast voice channel join:', error);
        }
      }
      
      // Add current user to the voice channel users list immediately
      setVoiceChannelUsers(prev => {
        const newMap = new Map(prev)
        newMap.set(currentUser.id, {
          userId: currentUser.id,
          userName: currentUser.username,
          displayName: currentUser.displayName,
          username: currentUser.username,
          channelId: channelId,
          voiceChannelId: channelId,
          joinedAt: new Date(),
          socketId: 'current-user' // placeholder
        })
        return newMap
      })
      
      setIsConnecting(false); // ✅ Clear connecting state on success
      return true;
    } catch (error) {
      console.error('❌ Failed to join voice channel:', error);
      setConnectionError(error.message);
      setIsConnecting(false);
      return false;
    }
  }, [currentUser, isConnecting, broadcastService, selectedServer]);

  // Leave voice channel
  const leaveVoiceChannel = useCallback(async () => {
    if (!currentVoiceChannel) return;

    try {
      console.log(`🎤 Leaving voice channel: ${currentVoiceChannel.name}`);
      
      await webRTCSignalingService.leaveVoiceChannel();
      
      // Broadcast voice channel leave to all server members via SignalR
      if (broadcastService && selectedServer && selectedServer !== 'home' && currentUser) {
        try {
          await broadcastService.broadcastUserLeftVoice(
            currentVoiceChannel.id, 
            currentUser.id, 
            selectedServer
          );
          console.log('✅ Voice channel leave broadcasted successfully');
        } catch (error) {
          console.warn('⚠️ Failed to broadcast voice channel leave:', error);
        }
      }
      
      setCurrentVoiceChannel(null);
      setVoiceChannelUsers(new Map());
    } catch (error) {
      console.error('❌ Failed to leave voice channel:', error);
    }
  }, [currentVoiceChannel, broadcastService, selectedServer, currentUser]);

  // Get voice status for a specific user
  const getUserVoiceStatus = useCallback((userId) => {
    return voiceChannelUsers.get(userId) || null;
  }, [voiceChannelUsers]);

  // Get users in current voice channel
  const getCurrentVoiceUsers = useCallback(() => {
    return Array.from(voiceChannelUsers.values());
  }, [voiceChannelUsers]);

  // Check if user is in voice
  const isUserInVoice = useCallback((userId) => {
    return voiceChannelUsers.has(userId);
  }, [voiceChannelUsers]);

  return {
    // State
    voiceChannelUsers: Array.from(voiceChannelUsers.values()),
    currentVoiceChannel,
    isConnecting,
    connectionError,
    isInVoiceChannel: !!currentVoiceChannel,
    
    // Actions
    joinVoiceChannel,
    leaveVoiceChannel,
    
    // Utilities
    getUserVoiceStatus,
    getCurrentVoiceUsers,
    isUserInVoice
  };
};

export default useVoiceState;

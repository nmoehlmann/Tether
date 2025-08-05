import { useState, useEffect, useCallback } from 'react'

/**
           console.log(`📊 [SIGNALR-VOICE] After join update, voice users map has ${newMap.size} users`)
          console.log(`📊 [SIGNALR-VOICE] Voice users in channel ${voiceChannelId}:`, Array.from(newMap.values()).filter(u => u.voiceChannelId === voiceChannelId))
          return newMap
        })
      } else if (action === 'leave') {re SignalR-based voice channel state management
 * This hook manages voice channel state through SignalR only - no WebRTC dependency
 */
const useSignalRVoiceState = (currentUser, selectedServer, signalRService) => {
  const [voiceChannelUsers, setVoiceChannelUsers] = useState(new Map())
  const [currentVoiceChannel, setCurrentVoiceChannel] = useState(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [connectionError, setConnectionError] = useState(null)

  console.log('🆕 [SIGNALR-VOICE] useSignalRVoiceState initialized with:', {
    currentUser: currentUser?.username,
    selectedServer,
    hasSignalR: !!signalRService
  })

  // Setup SignalR event listeners
  useEffect(() => {
    if (!signalRService || !currentUser) {
      console.log('⚠️ [SIGNALR-VOICE] Missing dependencies, skipping event setup')
      return
    }

    console.log('📡 [SIGNALR-VOICE] Setting up SignalR voice event listeners')

    // Listen for voice channel state changes
    const handleVoiceChannelStateChanged = (data) => {
      console.log('📢 [SIGNALR-VOICE] VoiceChannelStateChanged received:', data)
      console.log('📢 [SIGNALR-VOICE] Data properties:', Object.keys(data))
      console.log('📢 [SIGNALR-VOICE] VoiceChannelId:', data.VoiceChannelId, 'voiceChannelId:', data.voiceChannelId)
      console.log('📢 [SIGNALR-VOICE] Action:', data.Action, 'action:', data.action)
      
      // Handle case-insensitive properties since C# and JS may differ
      const voiceChannelId = data.VoiceChannelId || data.voiceChannelId
      const action = data.Action || data.action
      const userDetails = data.UserDetails || data.userDetails
      const userId = data.UserId || data.userId
      const timestamp = data.Timestamp || data.timestamp
      
      console.log('📢 [SIGNALR-VOICE] Normalized - voiceChannelId:', voiceChannelId, 'action:', action)
      
      // Update voice channel users based on the action
      if (action === 'join') {
        setVoiceChannelUsers(prev => {
          const newMap = new Map(prev)
          
          // Add all users from the voice channel update
          if (userDetails && Array.isArray(userDetails)) {
            userDetails.forEach(user => {
              const normalizedUser = {
                userId: user.Id || user.id,
                userName: user.Username || user.Name || user.username || user.name,
                displayName: user.Name || user.DisplayName || user.displayName || user.username,
                username: user.Username || user.username,
                channelId: voiceChannelId,
                voiceChannelId: voiceChannelId,
                joinedAt: new Date(timestamp || new Date()),
                socketId: `signalr-${user.Id || user.id}`
              }
              newMap.set(normalizedUser.userId, normalizedUser)
              console.log(`📥 [SIGNALR-VOICE] Added user ${normalizedUser.userId} (${normalizedUser.userName}) to voice channel ${voiceChannelId}`)
            })
          }
          
          console.log(`📊 [SIGNALR-VOICE] After join update, voice users map has ${newMap.size} users`)
          console.log(`📊 [SIGNALR-VOICE] Voice users in channel ${voiceChannelId}:`, Array.from(newMap.values()).filter(u => u.voiceChannelId === voiceChannelId))
          return newMap
        })
      } else if (action === 'leave') {
        setVoiceChannelUsers(prev => {
          const newMap = new Map(prev)
          
          console.log(`📤 [SIGNALR-VOICE] Processing leave event for user ${userId} from channel ${voiceChannelId}`)
          console.log(`📤 [SIGNALR-VOICE] Users before leave:`, Array.from(newMap.values()).map(u => `${u.userId}(${u.userName})`))
          
          // Remove user who left
          if (userId) {
            const removedUser = newMap.get(userId)
            if (removedUser) {
              newMap.delete(userId)
              console.log(`📤 [SIGNALR-VOICE] Successfully removed user ${userId} (${removedUser.userName}) from voice channel ${voiceChannelId}`)
            } else {
              console.log(`⚠️ [SIGNALR-VOICE] Tried to remove user ${userId} but they weren't in the map`)
            }
          }
          
          // If we have updated user details, use them to completely refresh the channel state
          if (userDetails && Array.isArray(userDetails)) {
            console.log(`📤 [SIGNALR-VOICE] Refreshing channel ${voiceChannelId} with ${userDetails.length} remaining users`)
            
            // Clear all users for this specific channel
            const filteredMap = new Map()
            newMap.forEach((user, uid) => {
              if (user.voiceChannelId !== voiceChannelId) {
                filteredMap.set(uid, user)
              }
            })
            
            // Add remaining users back
            userDetails.forEach(user => {
              const normalizedUser = {
                userId: user.Id || user.id,
                userName: user.Username || user.Name || user.username || user.name,
                displayName: user.Name || user.DisplayName || user.displayName || user.username,
                username: user.Username || user.username,
                channelId: voiceChannelId,
                voiceChannelId: voiceChannelId,
                joinedAt: new Date(timestamp || new Date()),
                socketId: `signalr-${user.Id || user.id}`
              }
              filteredMap.set(normalizedUser.userId, normalizedUser)
              console.log(`📥 [SIGNALR-VOICE] Retained user ${normalizedUser.userId} (${normalizedUser.userName}) in voice channel ${voiceChannelId}`)
            })
            
            console.log(`📊 [SIGNALR-VOICE] After leave update, voice users map has ${filteredMap.size} users`)
            console.log(`📊 [SIGNALR-VOICE] Voice users remaining in channel ${voiceChannelId}:`, Array.from(filteredMap.values()).filter(u => u.voiceChannelId === voiceChannelId))
            return filteredMap
          }
          
          console.log(`📊 [SIGNALR-VOICE] After simple leave update, voice users map has ${newMap.size} users`)
          console.log(`📊 [SIGNALR-VOICE] Voice users remaining in channel ${voiceChannelId}:`, Array.from(newMap.values()).filter(u => u.voiceChannelId === voiceChannelId))
          console.log(`📤 [SIGNALR-VOICE] Users after leave:`, Array.from(newMap.values()).map(u => `${u.userId}(${u.userName})`))
          return newMap
        })
      }
    }

    // Subscribe to voice channel state changes
    signalRService.setVoiceChannelStateChangedHandler(handleVoiceChannelStateChanged)

    // Subscribe to voice updates for the current server
    if (selectedServer && selectedServer !== 'home') {
      console.log(`📡 [SIGNALR-VOICE] Subscribing to voice updates for server ${selectedServer}`)
      
      // Clear existing voice users when switching servers
      setVoiceChannelUsers(new Map())
      console.log(`🧹 [SIGNALR-VOICE] Cleared voice users when switching to server ${selectedServer}`)
      
      signalRService.joinServerForVoiceUpdates(selectedServer)
        .then(() => {
          console.log(`✅ [SIGNALR-VOICE] Successfully subscribed to voice updates for server ${selectedServer}`)
          
          // Fetch initial voice channel state for the server
          return signalRService.getServerVoiceChannelState(selectedServer)
        })
        .then(voiceState => {
          console.log(`📊 [SIGNALR-VOICE] Processing initial voice state for server ${selectedServer}:`, voiceState)
          
          // Handle case-insensitive property names
          const voiceChannels = voiceState?.VoiceChannels || voiceState?.voiceChannels || []
          
          if (voiceChannels && voiceChannels.length > 0) {
            console.log(`📊 [SIGNALR-VOICE] Found ${voiceChannels.length} voice channels with users`)
            
            // Process each voice channel with users
            setVoiceChannelUsers(prev => {
              const newMap = new Map(prev)
              
              // Clear existing users for this server first
              const existingUsers = Array.from(newMap.values())
              existingUsers.forEach(user => {
                // We don't have server info in user objects, so we'll just update with new data
                // The new state will overwrite any stale data
              })
              
              // Add users from each voice channel
              voiceChannels.forEach(channelState => {
                const voiceChannelId = channelState.VoiceChannelId || channelState.voiceChannelId
                const userDetails = channelState.UserDetails || channelState.userDetails || []
                
                console.log(`📊 [SIGNALR-VOICE] Processing voice channel ${voiceChannelId} with ${userDetails.length} users`)
                
                userDetails.forEach(user => {
                  const normalizedUser = {
                    userId: user.Id || user.id,
                    userName: user.Username || user.Name || user.username || user.name,
                    displayName: user.Name || user.DisplayName || user.displayName || user.username,
                    username: user.Username || user.username,
                    channelId: voiceChannelId,
                    voiceChannelId: voiceChannelId,
                    joinedAt: new Date(),
                    socketId: `signalr-${user.Id || user.id}`
                  }
                  newMap.set(normalizedUser.userId, normalizedUser)
                  console.log(`📥 [SIGNALR-VOICE] Loaded initial user ${normalizedUser.userId} (${normalizedUser.userName}) in voice channel ${voiceChannelId}`)
                })
              })
              
              console.log(`📊 [SIGNALR-VOICE] Initial state loaded - voice users map now has ${newMap.size} users`)
              return newMap
            })
          } else {
            console.log(`📊 [SIGNALR-VOICE] No voice channels with users found for server ${selectedServer}`)
          }
        })
        .catch(error => {
          console.warn(`⚠️ [SIGNALR-VOICE] Failed to subscribe to voice updates or fetch initial state for server ${selectedServer}:`, error)
        })
    }

    // Cleanup function
    return () => {
      console.log('🧹 [SIGNALR-VOICE] Cleaning up SignalR voice event handlers')
      signalRService.setVoiceChannelStateChangedHandler(null)
      
      if (selectedServer && selectedServer !== 'home') {
        signalRService.leaveServerForVoiceUpdates(selectedServer)
          .catch(error => {
            console.warn(`⚠️ [SIGNALR-VOICE] Failed to unsubscribe from voice updates for server ${selectedServer}:`, error)
          })
      }
    }
  }, [signalRService, selectedServer, currentUser])

  // Join voice channel (SignalR only)
  const joinVoiceChannel = useCallback(async (channelId, channelName) => {
    if (!currentUser || !signalRService || isConnecting) {
      console.log('⚠️ [SIGNALR-VOICE] Cannot join voice channel - missing dependencies or already connecting')
      return false
    }

    try {
      setIsConnecting(true)
      setConnectionError(null)
      
      console.log(`🎤 [SIGNALR-VOICE] Joining voice channel: ${channelName} (${channelId})`)
      
      // Call SignalR JoinVoiceChannel method
      await signalRService.connection.getConnection().invoke('JoinVoiceChannel', channelId, currentUser.id)
      
      setCurrentVoiceChannel({ id: channelId, name: channelName })
      
      // Add current user to local state immediately (optimistic update)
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
          socketId: `local-${currentUser.id}`
        })
        console.log(`📈 [SIGNALR-VOICE] Optimistically added current user to voice channel ${channelId}`)
        return newMap
      })
      
      setIsConnecting(false)
      console.log(`✅ [SIGNALR-VOICE] Successfully joined voice channel ${channelId}`)
      return true
    } catch (error) {
      console.error('❌ [SIGNALR-VOICE] Failed to join voice channel:', error)
      setConnectionError(error.message)
      setIsConnecting(false)
      return false
    }
  }, [currentUser, signalRService, isConnecting])

  // Leave voice channel (SignalR only)
  const leaveVoiceChannel = useCallback(async () => {
    if (!currentVoiceChannel || !currentUser || !signalRService) {
      console.log('⚠️ [SIGNALR-VOICE] Cannot leave voice channel - missing dependencies')
      return
    }

    try {
      console.log(`🚪 [SIGNALR-VOICE] Leaving voice channel: ${currentVoiceChannel.name}`)
      
      // Call SignalR LeaveVoiceChannel method
      await signalRService.connection.getConnection().invoke('LeaveVoiceChannel', currentUser.id)
      
      // Remove current user from local state immediately (optimistic update)
      setVoiceChannelUsers(prev => {
        const newMap = new Map(prev)
        newMap.delete(currentUser.id)
        console.log(`📉 [SIGNALR-VOICE] Optimistically removed current user from voice channel`)
        return newMap
      })
      
      setCurrentVoiceChannel(null)
      console.log(`✅ [SIGNALR-VOICE] Successfully left voice channel`)
    } catch (error) {
      console.error('❌ [SIGNALR-VOICE] Failed to leave voice channel:', error)
    }
  }, [currentVoiceChannel, currentUser, signalRService])

  // Get voice status for a specific user
  const getUserVoiceStatus = useCallback((userId) => {
    return voiceChannelUsers.get(userId) || null
  }, [voiceChannelUsers])

  // Get users in current voice channel
  const getCurrentVoiceUsers = useCallback(() => {
    return Array.from(voiceChannelUsers.values())
  }, [voiceChannelUsers])

  // Check if user is in voice
  const isUserInVoice = useCallback((userId) => {
    return voiceChannelUsers.has(userId)
  }, [voiceChannelUsers])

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
  }
}

export default useSignalRVoiceState

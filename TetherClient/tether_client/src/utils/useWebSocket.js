import { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import { signalRService } from '../services/SignalRService';

export const useWebSocket = (currentUser) => {
  const isInitialized = useRef(false);
  const currentUserRef = useRef(currentUser);
  const [isConnected, setIsConnected] = useState(false);
  
  // Update ref when currentUser changes
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  // Set up connection state handler
  useEffect(() => {
    const handleConnectionStateChange = (connected) => {
      setIsConnected(connected);
    };

    signalRService.setConnectionStateChangedHandler(handleConnectionStateChange);
    
    // Set initial state
    setIsConnected(signalRService.getConnectionState());

    return () => {
      signalRService.setConnectionStateChangedHandler(null);
    };
  }, []);

  // Connect to WebSocket when user is available
  useEffect(() => {
    const connectToWebSocket = async () => {
      // Only connect if we have a user ID, aren't already initialized, and service isn't connected
      if (currentUser?.id && !isInitialized.current && !signalRService.getConnectionState()) {
        try {
          console.log('Connecting to SignalR for user:', currentUser.id);
          await signalRService.connect(currentUser.id);
          isInitialized.current = true;
        } catch (error) {
          console.error('Failed to connect to SignalR:', error);
          isInitialized.current = false;
        }
      } else if (currentUser?.id && signalRService.getConnectionState()) {
        // Already connected, just mark as initialized
        isInitialized.current = true;
        setIsConnected(true);
      }
    };

    connectToWebSocket();

    // Cleanup only on unmount or when user changes
    return () => {
      if (isInitialized.current && currentUser?.id !== currentUserRef.current?.id) {
        console.log('Cleaning up SignalR connection due to user change');
        signalRService.disconnect();
        signalRService.clearEventHandlers();
        isInitialized.current = false;
      }
    };
  }, [currentUser?.id]);

  // Memoize the return object to prevent re-renders
  return useMemo(() => ({
    // Connection state - use state instead of calling getConnectionState
    isConnected,
    
    // Direct access to signalRService for hooks that need it
    signalRService,
    
    // User presence
    isUserOnline: (userId) => signalRService.isUserOnline(userId),
    getOnlineUsers: () => signalRService.getOnlineUsers() || [],
    
    // Channel methods
    joinChannel: (channelId) => signalRService.joinChannel(channelId),
    leaveChannel: (channelId) => signalRService.leaveChannel(channelId),
    sendChannelMessage: (channelId, senderId, content) => 
      signalRService.sendChannelMessage(channelId, senderId, content),
    
    // Group chat methods
    joinGroupChat: (groupChatId) => signalRService.joinGroupChat(groupChatId),
    sendGroupMessage: (groupChatId, senderId, content) => 
      signalRService.sendGroupMessage(groupChatId, senderId, content),
    
    // Direct message methods
    joinDirectMessageThread: (threadId) => signalRService.joinDirectMessageThread(threadId),
    sendDirectMessage: (threadId, senderId, content) => 
      signalRService.sendDirectMessage(threadId, senderId, content),
    
    // Voice channel methods
    joinVoiceChannel: (voiceChannelId, userId) => signalRService.joinVoiceChannel(voiceChannelId, userId),
    leaveVoiceChannel: (userId) => signalRService.leaveVoiceChannel(userId),
    getVoiceChannelUsers: (voiceChannelId) => signalRService.getVoiceChannelUsers(voiceChannelId),
    
    // Server voice channel subscription methods
    joinServerForVoiceUpdates: (serverId) => signalRService.joinServerForVoiceUpdates(serverId),
    leaveServerForVoiceUpdates: (serverId) => signalRService.leaveServerForVoiceUpdates(serverId),
    getServerVoiceChannelState: (serverId) => signalRService.getServerVoiceChannelState(serverId),
    sendOffer: (voiceChannelId, fromUserId, toUserId, offer) => signalRService.sendOffer(voiceChannelId, fromUserId, toUserId, offer),
    sendAnswer: (voiceChannelId, fromUserId, toUserId, answer) => signalRService.sendAnswer(voiceChannelId, fromUserId, toUserId, answer),
    sendIceCandidate: (voiceChannelId, fromUserId, toUserId, candidate) => signalRService.sendIceCandidate(voiceChannelId, fromUserId, toUserId, candidate),
    
    // Voice channel state methods
    isInVoiceChannel: () => signalRService.isInVoiceChannel(),
    getCurrentVoiceChannel: () => signalRService.getCurrentVoiceChannel(),
    getVoiceChannelParticipants: () => signalRService.getVoiceChannelParticipants(),
    
    // Event handler setters
    setUserStatusChangedHandler: (handler) => 
      signalRService.setUserStatusChangedHandler(handler),
    setChannelMessageReceivedHandler: (handler) => 
      signalRService.setChannelMessageReceivedHandler(handler),
    setGroupMessageReceivedHandler: (handler) => 
      signalRService.setGroupMessageReceivedHandler(handler),
    setDirectMessageReceivedHandler: (handler) => 
      signalRService.setDirectMessageReceivedHandler(handler),
    setConnectionStateChangedHandler: (handler) => 
      signalRService.setConnectionStateChangedHandler(handler),
    
    // Voice channel event handlers
    setUserJoinedVoiceChannelHandler: (handler) => 
      signalRService.setUserJoinedVoiceChannelHandler(handler),
    setUserLeftVoiceChannelHandler: (handler) => 
      signalRService.setUserLeftVoiceChannelHandler(handler),
    setVoiceChannelStateChangedHandler: (handler) => 
      signalRService.setVoiceChannelStateChangedHandler(handler),
    setVoiceChannelParticipantsHandler: (handler) => 
      signalRService.setVoiceChannelParticipantsHandler(handler),
    setVoiceChannelDeletedHandler: (handler) => 
      signalRService.setVoiceChannelDeletedHandler(handler),
    setReceiveOfferHandler: (handler) => 
      signalRService.setReceiveOfferHandler(handler),
    setReceiveAnswerHandler: (handler) => 
      signalRService.setReceiveAnswerHandler(handler),
    setReceiveIceCandidateHandler: (handler) => 
      signalRService.setReceiveIceCandidateHandler(handler),
    
    // Cleanup method
    clearEventHandlers: () => signalRService.clearEventHandlers(),
    
    // ============================================
    // SIMPLE EVENT API (Socket.IO-like)
    // ============================================
    on: (eventName, handler) => signalRService.on(eventName, handler),
    off: (eventName, handler) => signalRService.off(eventName, handler),
    
  }), [isConnected]); // Only re-create when connection state changes
};

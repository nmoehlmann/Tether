import { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import { webSocketService } from '../services/WebSocketService';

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

    webSocketService.setConnectionStateChangedHandler(handleConnectionStateChange);
    
    // Set initial state
    setIsConnected(webSocketService.getConnectionState());

    return () => {
      webSocketService.setConnectionStateChangedHandler(null);
    };
  }, []);

  // Connect to WebSocket when user is available
  useEffect(() => {
    const connectToWebSocket = async () => {
      // Only connect if we have a user ID, aren't already initialized, and service isn't connected
      if (currentUser?.id && !isInitialized.current && !webSocketService.getConnectionState()) {
        try {
          console.log('Connecting to WebSocket for user:', currentUser.id);
          await webSocketService.connect(currentUser.id);
          isInitialized.current = true;
        } catch (error) {
          console.error('Failed to connect to WebSocket:', error);
          isInitialized.current = false;
        }
      } else if (currentUser?.id && webSocketService.getConnectionState()) {
        // Already connected, just mark as initialized
        isInitialized.current = true;
        setIsConnected(true);
      }
    };

    connectToWebSocket();

    // Cleanup only on unmount or when user changes
    return () => {
      if (isInitialized.current && currentUser?.id !== currentUserRef.current?.id) {
        console.log('Cleaning up WebSocket connection due to user change');
        webSocketService.disconnect();
        webSocketService.clearEventHandlers();
        isInitialized.current = false;
      }
    };
  }, [currentUser?.id]);

  // Memoize the return object to prevent re-renders
  return useMemo(() => ({
    // Connection state - use state instead of calling getConnectionState
    isConnected,
    
    // User presence
    isUserOnline: (userId) => webSocketService.isUserOnline(userId),
    getOnlineUsers: () => webSocketService.getOnlineUsers() || [],
    
    // Channel methods
    joinChannel: (channelId) => webSocketService.joinChannel(channelId),
    leaveChannel: (channelId) => webSocketService.leaveChannel(channelId),
    sendChannelMessage: (channelId, senderId, content) => 
      webSocketService.sendChannelMessage(channelId, senderId, content),
    
    // Group chat methods
    joinGroupChat: (groupChatId) => webSocketService.joinGroupChat(groupChatId),
    sendGroupMessage: (groupChatId, senderId, content) => 
      webSocketService.sendGroupMessage(groupChatId, senderId, content),
    
    // Direct message methods
    joinDirectMessageThread: (threadId) => webSocketService.joinDirectMessageThread(threadId),
    sendDirectMessage: (threadId, senderId, content) => 
      webSocketService.sendDirectMessage(threadId, senderId, content),
    
    // Voice channel methods
    joinVoiceChannel: (voiceChannelId, userId) => webSocketService.joinVoiceChannel(voiceChannelId, userId),
    leaveVoiceChannel: (userId) => webSocketService.leaveVoiceChannel(userId),
    getVoiceChannelUsers: (voiceChannelId) => webSocketService.getVoiceChannelUsers(voiceChannelId),
    
    // Server voice channel subscription methods
    joinServerForVoiceUpdates: (serverId) => webSocketService.joinServerForVoiceUpdates(serverId),
    leaveServerForVoiceUpdates: (serverId) => webSocketService.leaveServerForVoiceUpdates(serverId),
    getServerVoiceChannelState: (serverId) => webSocketService.getServerVoiceChannelState(serverId),
    sendOffer: (voiceChannelId, fromUserId, toUserId, offer) => webSocketService.sendOffer(voiceChannelId, fromUserId, toUserId, offer),
    sendAnswer: (voiceChannelId, fromUserId, toUserId, answer) => webSocketService.sendAnswer(voiceChannelId, fromUserId, toUserId, answer),
    sendIceCandidate: (voiceChannelId, fromUserId, toUserId, candidate) => webSocketService.sendIceCandidate(voiceChannelId, fromUserId, toUserId, candidate),
    
    // Voice channel state methods
    isInVoiceChannel: () => webSocketService.isInVoiceChannel(),
    getCurrentVoiceChannel: () => webSocketService.getCurrentVoiceChannel(),
    getVoiceChannelParticipants: () => webSocketService.getVoiceChannelParticipants(),
    
    // Event handler setters
    setUserStatusChangedHandler: (handler) => 
      webSocketService.setUserStatusChangedHandler(handler),
    setChannelMessageReceivedHandler: (handler) => 
      webSocketService.setChannelMessageReceivedHandler(handler),
    setGroupMessageReceivedHandler: (handler) => 
      webSocketService.setGroupMessageReceivedHandler(handler),
    setDirectMessageReceivedHandler: (handler) => 
      webSocketService.setDirectMessageReceivedHandler(handler),
    setConnectionStateChangedHandler: (handler) => 
      webSocketService.setConnectionStateChangedHandler(handler),
    
    // Voice channel event handlers
    setUserJoinedVoiceChannelHandler: (handler) => 
      webSocketService.setUserJoinedVoiceChannelHandler(handler),
    setUserLeftVoiceChannelHandler: (handler) => 
      webSocketService.setUserLeftVoiceChannelHandler(handler),
    setVoiceChannelStateChangedHandler: (handler) => 
      webSocketService.setVoiceChannelStateChangedHandler(handler),
    setVoiceChannelParticipantsHandler: (handler) => 
      webSocketService.setVoiceChannelParticipantsHandler(handler),
    setVoiceChannelDeletedHandler: (handler) => 
      webSocketService.setVoiceChannelDeletedHandler(handler),
    setReceiveOfferHandler: (handler) => 
      webSocketService.setReceiveOfferHandler(handler),
    setReceiveAnswerHandler: (handler) => 
      webSocketService.setReceiveAnswerHandler(handler),
    setReceiveIceCandidateHandler: (handler) => 
      webSocketService.setReceiveIceCandidateHandler(handler),
    
    // Cleanup method
    clearEventHandlers: () => webSocketService.clearEventHandlers(),
  }), [isConnected]); // Only re-create when connection state changes
};

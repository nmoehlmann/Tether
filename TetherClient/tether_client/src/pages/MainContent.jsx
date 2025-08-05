import React, { useState, useEffect } from 'react';
import { HiChatBubbleLeft, HiUsers } from 'react-icons/hi2';
import '../styles/MainContent.css';
import MessageList from '../components/MessageList';
import MessageInput from '../components/MessageInput';
import { directMessagesService } from '../services/DirectMessagesService';
import { groupMessagesService } from '../services/GroupMessagesService';
import { channelMessagesService } from '../services/ChannelMessagesService';

const MainContent = ({ selectedServer, selectedChannel, children, servers = [], channels = [], directMessages = [], groupChats = [], currentUser, webSocket, onlineUsers = new Set() }) => {
  // State for managing messages
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState(null);

  // Set up WebSocket event handlers for real-time message updates
  useEffect(() => {
    if (!webSocket) return;

    // Handle incoming group messages
    const handleGroupMessage = (message) => {
      console.log('Received group message in MainContent:', message);
      
      // Only add the message if we're currently viewing this group chat
      if (selectedServer === 'home' && 
          selectedChannel === `gc-${message.groupChatId}`) {
        setMessages(prev => {
          // Check if message already exists to prevent duplicates
          const messageExists = prev.some(msg => msg.id === message.id);
          if (messageExists) return prev;
          
          // Add the new message to the list
          return [...prev, message];
        });
      }
    };

    // Handle incoming channel messages  
    const handleChannelMessage = (message) => {
      console.log('Received channel message in MainContent:', message);
      
      // Only add the message if we're currently viewing this channel
      if (selectedServer !== 'home' && 
          selectedChannel === message.channelId) {
        setMessages(prev => {
          // Check if message already exists to prevent duplicates
          const messageExists = prev.some(msg => msg.id === message.id);
          if (messageExists) return prev;
          
          // Add the new message to the list
          return [...prev, message];
        });
      }
    };

    // Handle incoming direct messages
    const handleDirectMessage = (message) => {
      console.log('Received direct message in MainContent:', message);
      
      // Only add the message if we're currently viewing this DM thread
      if (selectedServer === 'home' && 
          selectedChannel === `dm-${message.threadId}`) {
        setMessages(prev => {
          // Check if message already exists to prevent duplicates
          const messageExists = prev.some(msg => msg.id === message.id);
          if (messageExists) return prev;
          
          // Add the new message to the list
          return [...prev, message];
        });
      }
    };

    // Set up the event handlers
    webSocket.setGroupMessageReceivedHandler(handleGroupMessage);
    webSocket.setChannelMessageReceivedHandler(handleChannelMessage);
    webSocket.setDirectMessageReceivedHandler(handleDirectMessage);

    // Cleanup function to remove handlers
    return () => {
      webSocket.setGroupMessageReceivedHandler(null);
      webSocket.setChannelMessageReceivedHandler(null);
      webSocket.setDirectMessageReceivedHandler(null);
    };
  }, [webSocket, selectedServer, selectedChannel]); // Re-run when channel selection changes



  /**
   * Effect to fetch messages when a direct message thread, group chat, or channel is selected
   * Clears messages when switching away from message contexts
   */
  useEffect(() => {
    const fetchMessages = async () => {
      // Handle direct message threads
      if (selectedServer === 'home' && 
          typeof selectedChannel === 'string' && 
          selectedChannel.startsWith('dm-')) {
        
        const dmId = selectedChannel.replace('dm-', '');
        
        try {
          setMessagesLoading(true);
          setMessagesError(null);
          const dmMessages = await directMessagesService.getMessagesForThread(dmId);
          setMessages(dmMessages || []);
        } catch (error) {
          console.error('Failed to fetch DM messages:', error);
          setMessagesError('Failed to load messages');
          setMessages([]);
        } finally {
          setMessagesLoading(false);
        }
      } 
      // Handle group chat messages
      else if (selectedServer === 'home' && 
               typeof selectedChannel === 'string' && 
               selectedChannel.startsWith('gc-')) {
        
        const gcId = selectedChannel.replace('gc-', '');
        
        try {
          setMessagesLoading(true);
          setMessagesError(null);
          const gcMessages = await groupMessagesService.getMessagesForGroupChat(gcId);
          setMessages(gcMessages || []);
        } catch (error) {
          console.error('Failed to fetch group chat messages:', error);
          setMessagesError('Failed to load messages');
          setMessages([]);
        } finally {
          setMessagesLoading(false);
        }
      }
      // Handle server channel messages
      else if (selectedServer !== 'home' && selectedChannel) {
        
        try {
          setMessagesLoading(true);
          setMessagesError(null);
          const channelMessages = await channelMessagesService.getMessagesForChannel(selectedChannel);
          setMessages(channelMessages || []);
        } catch (error) {
          console.error('Failed to fetch channel messages:', error);
          setMessagesError('Failed to load messages');
          setMessages([]);
        } finally {
          setMessagesLoading(false);
        }
      } else {
        // Clear messages when not viewing any message context
        setMessages([]);
        setMessagesError(null);
        setMessagesLoading(false);
      }
    };

    fetchMessages();
  }, [selectedServer, selectedChannel]);

  /**
   * Handle when a new message is sent
   * Adds the new message to the current messages list
   */
  const handleMessageSent = (updatedMessages) => {
    setMessages(updatedMessages);
  };

  /**
   * Get the current thread ID for direct messages
   */
  const getCurrentThreadId = () => {
    if (selectedServer === 'home' && 
        typeof selectedChannel === 'string' && 
        selectedChannel.startsWith('dm-')) {
      return selectedChannel.replace('dm-', '');
    }
    return null;
  };

  /**
   * Get the current group chat ID for group chats
   */
  const getCurrentGroupChatId = () => {
    if (selectedServer === 'home' && 
        typeof selectedChannel === 'string' && 
        selectedChannel.startsWith('gc-')) {
      return selectedChannel.replace('gc-', '');
    }
    return null;
  };

  /**
   * Get the current channel ID for server channels
   */
  const getCurrentChannelId = () => {
    if (selectedServer !== 'home' && selectedChannel) {
      return selectedChannel;
    }
    return null;
  };

  /**
   * Handle message deletion
   * Removes the message from the server and updates the local state
   * Works for direct messages, group chats, and channels
   */
  const handleDeleteMessage = async (messageId) => {
    try {
      // Optimistically remove from UI first
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
      
      // Determine message type and delete accordingly
      const threadId = getCurrentThreadId();
      const groupChatId = getCurrentGroupChatId();
      const channelId = getCurrentChannelId();
      
      if (threadId) {
        // Delete direct message
        await directMessagesService.deleteMessage(messageId);
      } else if (groupChatId) {
        // Delete group message
        await groupMessagesService.deleteMessage(messageId);
      } else if (channelId) {
        // Delete channel message
        await channelMessagesService.deleteMessage(messageId);
      }
      
      console.log('Message deleted successfully');
    } catch (error) {
      console.error('Failed to delete message:', error);
      
      // Refresh messages to ensure consistency
      const threadId = getCurrentThreadId();
      const groupChatId = getCurrentGroupChatId();
      const channelId = getCurrentChannelId();
      
      if (threadId || groupChatId || channelId) {
        try {
          let updatedMessages;
          if (threadId) {
            updatedMessages = await directMessagesService.getMessagesForThread(threadId);
          } else if (groupChatId) {
            updatedMessages = await groupMessagesService.getMessagesForGroupChat(groupChatId);
          } else if (channelId) {
            updatedMessages = await channelMessagesService.getMessagesForChannel(channelId);
          }
          setMessages(updatedMessages || []);
        } catch (refreshError) {
          console.error('Failed to refresh messages:', refreshError);
          setMessagesError('Failed to refresh messages after delete error');
        }
      }
    }
  };

  /**
   * Determines the display name for the current selection
   * This function handles different contexts:
   * - Home view: Shows DM participant name or group chat name
   * - Server view: Shows channel name
   * - No selection: Shows appropriate fallback text
   */
  const getChannelName = () => {
    // Handle home view (direct messages and group chats)
    if (selectedServer === 'home') {
      if (typeof selectedChannel === 'string') {
        // Direct message thread selected
        if (selectedChannel.startsWith('dm-')) {
          const dmId = selectedChannel.replace('dm-', ''); // Extract thread ID
          const dm = directMessages.find(dm => dm.id === dmId);
          // Use the other participant's display name or fallback
          return dm?.otherParticipant?.displayName || dm?.otherParticipant?.username || 'Direct Message';
        } 
        // Group chat selected
        else if (selectedChannel.startsWith('gc-')) {
          const gcId = selectedChannel.replace('gc-', ''); // Extract group chat ID
          const gc = groupChats.find(gc => gc.id === gcId);
          return gc?.name || 'Group Chat';
        }
      }
      return 'Home'; // No specific selection in home view
    }
    
    // Handle server view - find the selected channel
    const channel = channels.find(c => c.id === selectedChannel);
    return channel?.name || 'Select a channel';
  };

  /**
   * Generates contextual welcome messages based on current selection
   * Provides different messaging for home view vs server view
   */
  const getWelcomeMessage = () => {
    // Home view welcome message
    if (selectedServer === 'home') {
      return 'Welcome to your Home! Select a direct message or group chat to start chatting.';
    }
    
    // Server view welcome message - includes server and channel context
    const server = servers.find(s => s.id === selectedServer);
    const serverName = server?.name || 'this server';
    return `Welcome to ${getChannelName()} in ${serverName}!`;
  };

  return (
    <div className="main-content">
      {/* Header bar showing current context with appropriate icon */}
      <div className="content-header">
        {/* Icon selection based on context */}
        {selectedServer === 'home' && typeof selectedChannel === 'string' && selectedChannel.startsWith('dm-') ? <HiChatBubbleLeft /> : // DM icon
         selectedServer === 'home' && typeof selectedChannel === 'string' && selectedChannel.startsWith('gc-') ? <HiUsers /> : // Group chat icon
         '#'} {getChannelName()} {/* Channel icon or context name */}
      </div>
      
      {/* Main content area */}
      <div className="content-body">
        {children ? (
          children
        ) : (selectedServer === 'home' && typeof selectedChannel === 'string' && selectedChannel.startsWith('dm-')) ||
           (selectedServer === 'home' && typeof selectedChannel === 'string' && selectedChannel.startsWith('gc-')) ||
           (selectedServer !== 'home' && selectedChannel) ? (
          <div className="message-area">
            <MessageList 
              messages={messages}
              currentUser={currentUser}
              loading={messagesLoading}
              error={messagesError}
              onDeleteMessage={handleDeleteMessage}
              onlineUsers={onlineUsers}
            />
            {/* Show MessageInput for direct messages, group chats, and channels */}
            {selectedServer === 'home' && 
             typeof selectedChannel === 'string' && 
             selectedChannel.startsWith('dm-') && (
              <MessageInput 
                threadId={getCurrentThreadId()}
                currentUser={currentUser}
                onMessageSent={handleMessageSent}
                type="dm"
                webSocket={webSocket}
              />
            )}
            {selectedServer === 'home' && 
             typeof selectedChannel === 'string' && 
             selectedChannel.startsWith('gc-') && (
              <MessageInput 
                groupChatId={getCurrentGroupChatId()}
                currentUser={currentUser}
                onMessageSent={handleMessageSent}
                type="gc"
                webSocket={webSocket}
              />
            )}
            {selectedServer !== 'home' && selectedChannel && (
              <MessageInput 
                channelId={getCurrentChannelId()}
                currentUser={currentUser}
                onMessageSent={handleMessageSent}
                type="channel"
                webSocket={webSocket}
              />
            )}
          </div>
        ) : (
          <div>
            <h2>{getWelcomeMessage()}</h2>
            <p>This is where your messages will appear.</p>
            {selectedServer !== 'home' && (
              <>
                <p>Current Server: {servers.find(s => s.id === selectedServer)?.name || selectedServer}</p>
                <p>Current Channel: {getChannelName()}</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MainContent;

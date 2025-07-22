import React, { useState, useEffect } from 'react';
import '../styles/MainContent.css';
import MessageList from '../components/MessageList';
import { directMessagesService } from '../services/DirectMessagesService';
import { groupMessagesService } from '../services/GroupMessagesService';
import { channelMessagesService } from '../services/ChannelMessagesService';

const MainContent = ({ selectedServer, selectedChannel, children, servers = [], channels = [], directMessages = [], groupChats = [], currentUser }) => {
  // State for managing messages
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState(null);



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
        {selectedServer === 'home' && typeof selectedChannel === 'string' && selectedChannel.startsWith('dm-') ? '💬' : // DM icon
         selectedServer === 'home' && typeof selectedChannel === 'string' && selectedChannel.startsWith('gc-') ? '👥' : // Group chat icon
         '#'} {getChannelName()} {/* Channel icon or context name */}
      </div>
      
      {/* Main content area */}
      <div className="content-body">
        {children ? (
          children
        ) : (selectedServer === 'home' && typeof selectedChannel === 'string' && selectedChannel.startsWith('dm-')) ||
           (selectedServer === 'home' && typeof selectedChannel === 'string' && selectedChannel.startsWith('gc-')) ||
           (selectedServer !== 'home' && selectedChannel) ? (
          <MessageList 
            messages={messages}
            currentUser={currentUser}
            loading={messagesLoading}
            error={messagesError}
          />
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

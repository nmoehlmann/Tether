import React, { useState } from 'react';
import '../styles/MessageInput.css';
import DirectMessage from '../models/DirectMessage';
import GroupMessage from '../models/GroupMessage';
import ChannelMessage from '../models/ChannelMessage';
import { directMessagesService } from '../services/DirectMessagesService';
import { groupMessagesService } from '../services/GroupMessagesService';
import { channelMessagesService } from '../services/ChannelMessagesService';

const MessageInput = ({ threadId, groupChatId, channelId, currentUser, onMessageSent, type = 'dm', webSocket }) => {
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!message.trim() || isSending) return;

    try {
      setIsSending(true);
      
      // Debug logging
      console.log('MessageInput - WebSocket check:', {
        webSocketExists: !!webSocket,
        isConnected: webSocket?.isConnected,
        type: type,
        groupChatId: groupChatId
      });
      
      // Use WebSocket for real-time messaging if available and connected
      if (webSocket?.isConnected) {
        console.log('Using WebSocket to send message');
        if (type === 'dm') {
          await webSocket.sendDirectMessage(parseInt(threadId), currentUser.id, message.trim());
        } else if (type === 'gc') {
          await webSocket.sendGroupMessage(parseInt(groupChatId), currentUser.id, message.trim());
        } else if (type === 'channel') {
          await webSocket.sendChannelMessage(parseInt(channelId), currentUser.id, message.trim());
        }
      } else {
        console.log('Falling back to HTTP API');
        // Fallback to HTTP API if WebSocket is not available
        if (type === 'dm') {
          // Handle Direct Message
          const directMessage = new DirectMessage({
            threadId: parseInt(threadId),
            senderId: currentUser.id,
            content: message.trim(),
            embedUrl: null,
            embedType: null,
            embedTitle: null
          });

          await directMessagesService.createMessageForThread(directMessage);
          const updatedMessages = await directMessagesService.getMessagesForThread(threadId);
          
          if (onMessageSent) {
            onMessageSent(updatedMessages);
          }
        } else if (type === 'gc') {
          // Handle Group Chat Message
          const groupMessage = new GroupMessage({
            senderId: currentUser.id,
            groupChatId: parseInt(groupChatId),
            content: message.trim(),
            embedUrl: null,
            embedType: null,
            embedTitle: null
          });

          await groupMessagesService.createMessageForGroup(groupMessage);
          const updatedMessages = await groupMessagesService.getMessagesForGroupChat(groupChatId);
          
          if (onMessageSent) {
            onMessageSent(updatedMessages);
          }
        } else if (type === 'channel') {
          // Handle Channel Message
          const channelMessage = new ChannelMessage({
            channelId: parseInt(channelId),
            senderId: currentUser.id,
            content: message.trim(),
            embedUrl: null,
            embedType: null,
            embedTitle: null
          });

          await channelMessagesService.createMessageForChannel(channelMessage);
          const updatedMessages = await channelMessagesService.getMessagesForChannel(channelId);
          
          if (onMessageSent) {
            onMessageSent(updatedMessages);
          }
        }
      }
      
      // Clear input after successful send
      setMessage('');
      
    } catch (error) {
      console.error('Failed to send message:', error);
      // TODO: Show user-friendly error message
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="message-input-container">
      <form onSubmit={handleSubmit} className="message-input-form">
        <div className="message-input-wrapper">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type a message..."
            className="message-input"
            disabled={isSending}
            maxLength={2000}
          />
        </div>
      </form>
    </div>
  );
};

export default MessageInput;

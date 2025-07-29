# Tether 2.0 Voice Chat Integration Guide

## Overview
Your Tether 2.0 application now has a fully integrated voice chat system that combines your ASP.NET Core backend with a React frontend using WebRTC for peer-to-peer audio/video communication and SignalR for real-time signaling.

## Backend Implementation

### 1. Voice Channels Controller (`VoiceChannelsController.cs`)
- **GET /api/voicechannels/server/{serverId}**: Get all voice channels for a server
- **POST /api/voicechannels**: Create a new voice channel
- **GET /api/voicechannels/{id}**: Get a specific voice channel
- **PUT /api/voicechannels/{id}**: Update a voice channel
- **DELETE /api/voicechannels/{id}**: Delete a voice channel (also disconnects all users)

### 2. ChatHub SignalR Methods

#### Voice Channel Management
- `JoinVoiceChannel(int voiceChannelId, int userId)`: Join a voice channel
- `LeaveVoiceChannel(int userId)`: Leave current voice channel
- `JoinServerForVoiceUpdates(int serverId)`: Subscribe to voice updates for a server
- `LeaveServerForVoiceUpdates(int serverId)`: Unsubscribe from voice updates
- `GetServerVoiceChannelState(int serverId)`: Get current voice channel state

#### WebRTC Signaling
- `SendOffer(int voiceChannelId, int fromUserId, int toUserId, object offer)`: Send WebRTC offer
- `SendAnswer(int voiceChannelId, int fromUserId, int toUserId, object answer)`: Send WebRTC answer
- `SendIceCandidate(int voiceChannelId, int fromUserId, int toUserId, object candidate)`: Send ICE candidate

#### SignalR Events Sent to Clients
- `UserJoinedVoiceChannel`: When a user joins a voice channel
- `UserLeftVoiceChannel`: When a user leaves a voice channel
- `VoiceChannelStateChanged`: Unified event for voice channel state changes
- `VoiceChannelParticipants`: Participant list updates
- `VoiceChannelDeleted`: When a voice channel is deleted
- `ReceiveOffer`: WebRTC offer from another user
- `ReceiveAnswer`: WebRTC answer from another user
- `ReceiveIceCandidate`: ICE candidate from another user

## Frontend Implementation

### 1. Components

#### VoiceChannel Component (`VoiceChannel.jsx`)
- Modal interface for active voice chat
- WebRTC media controls (mute, video toggle)
- Participant list with connection states
- Video grid for video calls
- Integrates with WebSocket and WebRTC services

#### VoiceChannelList Component (`VoiceChannelList.jsx`) [NEW]
- Server-specific voice channel management
- Real-time participant updates
- Voice channel creation
- Click-to-join interface

### 2. Services

#### VoiceChannelsService (`VoiceChannelsService.js`)
- HTTP API wrapper for voice channel operations
- CRUD operations for voice channels
- Uses VoiceChannel model for data consistency

#### WebRTCService (`WebRTCService.js`)
- Peer-to-peer audio/video connections
- Media device management
- ICE candidate handling
- Connection state management

#### VoiceChannelManager (`VoiceChannelManager.js`)
- WebSocket communication for voice channels
- SignalR method invocations
- Local state management

### 3. Models

#### VoiceChannel Model (`VoiceChannel.js`) [NEW]
- Consistent data structure for voice channels
- Participant management methods
- API serialization helpers

## Integration Points

### 1. Layout Component Integration
The `Layout.jsx` component orchestrates the entire voice chat system:

```jsx
// WebRTC service initialization
const [webRTCService] = useState(() => new WebRTCService());

// Voice channel click handler
const handleVoiceChannelClick = async (channel) => {
  // Join voice channel via WebSocket
  await webSocket.joinVoiceChannel(channel.id, currentUser.id);
  // Show voice channel UI
  setCurrentVoiceChannel(channel);
  setShowVoiceChannel(true);
};

// VoiceChannel component usage
<VoiceChannel
  isOpen={showVoiceChannel}
  onClose={handleLeaveVoiceChannel}
  channelName={currentVoiceChannel.name}
  channelId={currentVoiceChannel.id}
  participants={voiceChannelParticipants}
  currentUser={currentUser}
  webSocket={webSocket}
  webRTCService={webRTCService}
  onlineUsers={onlineUsers}
/>
```

### 2. ChannelSidebar Integration
The `ChannelSidebar.jsx` displays voice channels with real-time participant updates:

```jsx
// Voice channels are filtered and displayed
const voiceChannels = channels.filter(channel => channel.type === 'voice');

// Real-time participant tracking
const [voiceChannelParticipants, setVoiceChannelParticipants] = useState(new Map());

// Voice channel state event handler
const handleVoiceChannelStateChanged = async (data) => {
  setVoiceChannelParticipants(prev => {
    const newMap = new Map(prev);
    newMap.set(data.VoiceChannelId, new Set(data.UsersInChannel || []));
    return newMap;
  });
};
```

## Usage Flow

### 1. Joining a Voice Channel
1. User clicks on a voice channel in the sidebar
2. `handleVoiceChannelClick` is triggered in Layout
3. WebSocket `joinVoiceChannel` method is called
4. Backend adds user to voice channel group
5. `UserJoinedVoiceChannel` event is broadcast to all participants
6. Frontend shows VoiceChannel modal
7. WebRTC connections are established between participants

### 2. WebRTC Connection Process
1. New user joins voice channel
2. Existing participants receive `UserJoinedVoiceChannel` event
3. Each existing participant creates WebRTC offer for new user
4. Offers are sent via `SendOffer` SignalR method
5. New user receives offers and creates answers
6. Answers are sent back via `SendAnswer` SignalR method
7. ICE candidates are exchanged via `SendIceCandidate`
8. Peer-to-peer audio/video connections are established

### 3. Real-time Updates
- Voice channel participant lists update in real-time
- Connection states are tracked and displayed
- Users can see who's talking/connected in each voice channel
- Voice channels show participant count in the sidebar

## Security Features

### 1. Backend Security
- JWT authentication required for all voice channel operations
- Users must be server members to access voice channels
- WebRTC signaling only works between users in the same voice channel
- Automatic cleanup when users disconnect

### 2. Frontend Security
- WebRTC uses STUN servers for NAT traversal
- No direct IP exposure between clients
- Secure token-based WebSocket authentication

## Browser Compatibility

### Supported Features
- **Audio**: All modern browsers
- **Video**: Chrome, Firefox, Safari, Edge
- **Screen Sharing**: Chrome, Firefox, Edge (with user permission)

### Required Permissions
- Microphone access (required for voice chat)
- Camera access (optional for video chat)
- Notification permissions (for background alerts)

## Performance Considerations

### Backend
- Voice channel state is maintained in memory using ConcurrentDictionary
- Automatic cleanup of empty voice channels
- Efficient user lookup using cached accounts service

### Frontend
- WebRTC connections are peer-to-peer (no server bandwidth usage)
- Optimistic updates for better UX
- Connection state caching to prevent unnecessary API calls
- Efficient participant list updates using React state management

## Troubleshooting

### Common Issues
1. **Microphone not working**: Check browser permissions
2. **No audio from other users**: Verify WebRTC peer connections
3. **Connection failures**: Check STUN server accessibility
4. **SignalR disconnections**: Verify JWT token validity

### Debug Information
- All WebRTC events are logged to browser console
- SignalR connection state is tracked and displayed
- Voice channel participant changes are logged
- Network connection states are monitored

## Future Enhancements

### Potential Features
- **Push-to-talk** functionality
- **Screen sharing** capabilities
- **Recording** voice channel sessions
- **Voice channel permissions** (admin-only channels)
- **Regional voice servers** for better latency
- **Voice activity detection** for automatic muting
- **Audio quality settings** (bitrate, sample rate)

This integration provides a robust, scalable voice chat system that rivals commercial solutions while being tailored to your Tether application's specific needs.

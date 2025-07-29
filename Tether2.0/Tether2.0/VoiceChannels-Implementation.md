# Voice Channels Implementation

## Database Migration Required

You need to add a `type` column to your `channels` table to support voice channels:

```sql
-- Add type column to channels table
ALTER TABLE channels 
ADD COLUMN type VARCHAR(10) DEFAULT 'text' NOT NULL;

-- Update existing channels to be text channels
UPDATE channels SET type = 'text' WHERE type IS NULL;

-- Optional: Add a check constraint to ensure only valid types
ALTER TABLE channels 
ADD CONSTRAINT channels_type_check 
CHECK (type IN ('text', 'voice'));
```

## Voice Channels Implementation Overview

### Features Implemented:

1. **Voice Channel Management**
   - Create, read, update, delete voice channels
   - Separate API endpoints for voice channels (`/api/voicechannels`)
   - Voice channels are distinguished by `type = 'voice'` in the database

2. **Real-time Voice Channel State**
   - Track users currently in voice channels
   - Real-time notifications when users join/leave voice channels
   - Voice channel participant lists

3. **WebRTC Signaling Server**
   - Your SignalR ChatHub now acts as a WebRTC signaling server
   - Exchange offers, answers, and ICE candidates between clients
   - Secure signaling - only users in the same voice channel can exchange signals

### API Endpoints Added:

#### Voice Channels Controller (`/api/voicechannels`)
- `GET /api/voicechannels/server/{serverId}` - Get voice channels for a server
- `POST /api/voicechannels` - Create a voice channel
- `GET /api/voicechannels/{id}` - Get specific voice channel
- `PUT /api/voicechannels/{id}` - Update voice channel
- `DELETE /api/voicechannels/{id}` - Delete voice channel

### SignalR Methods Added:

#### Voice Channel Management
- `JoinVoiceChannel(voiceChannelId, userId)` - Join a voice channel
- `LeaveVoiceChannel(userId)` - Leave current voice channel
- `GetVoiceChannelUsers(voiceChannelId)` - Get users in voice channel

#### WebRTC Signaling
- `SendOffer(voiceChannelId, fromUserId, toUserId, offer)` - Send WebRTC offer
- `SendAnswer(voiceChannelId, fromUserId, toUserId, answer)` - Send WebRTC answer
- `SendIceCandidate(voiceChannelId, fromUserId, toUserId, candidate)` - Send ICE candidate

#### SignalR Events (Frontend should listen for these)
- `UserJoinedVoiceChannel` - When a user joins a voice channel
- `UserLeftVoiceChannel` - When a user leaves a voice channel
- `VoiceChannelParticipants` - List of current participants
- `ReceiveOffer` - Incoming WebRTC offer
- `ReceiveAnswer` - Incoming WebRTC answer
- `ReceiveIceCandidate` - Incoming ICE candidate
- `VoiceChannelDeleted` - Voice channel was deleted

### Models Added:

1. **Channel** (updated)
   - Added `Type` property (default: "text")

2. **VoiceChannelState**
   - Tracks voice channel state and participants

3. **VoiceChannelUser**
   - Represents a user in a voice channel with metadata

### Frontend Integration Notes:

1. **Voice Channel UI**
   - Display voice channels separately from text channels
   - Show user count and participant list for active voice channels
   - Join/Leave buttons for voice channels

2. **WebRTC Integration**
   - Use the SignalR events to establish WebRTC peer connections
   - Handle offer/answer/ICE candidate exchange
   - Manage audio streams between peers

3. **Example Frontend Flow**
   ```javascript
   // Join voice channel
   connection.invoke("JoinVoiceChannel", voiceChannelId, currentUserId);
   
   // Listen for new participants
   connection.on("UserJoinedVoiceChannel", (data) => {
       // Initiate WebRTC connection to new user
       createPeerConnection(data.UserId);
   });
   
   // Handle WebRTC signaling
   connection.on("ReceiveOffer", (data) => {
       // Process incoming WebRTC offer
       handleIncomingOffer(data);
   });
   ```

### Security Features:

- Users can only exchange WebRTC signals with users in the same voice channel
- Voice channel access respects existing server member permissions
- JWT authentication required for all voice operations
- Automatic cleanup when users disconnect

This implementation provides a complete foundation for voice chat functionality using WebRTC for peer-to-peer audio and your existing SignalR infrastructure for signaling!
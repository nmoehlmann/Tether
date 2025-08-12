# Simple-Peer WebRTC Server

## Overview

This is a WebRTC signaling server that enables real-time voice and video communication in the Tether application. It uses WebSockets for signaling and works in conjunction with the simple-peer library to establish peer-to-peer connections between users in voice channels.

WebSockets are used for signaling in combination with the simple-peer library. Ultimately, this server is used to establish peer-to-peer connections between users solely within voice channels (not responsible for messaging).

## Technologies Used

- **Node.js**: Server runs on Node.js
- **ws**: WebSocket implementation
- **simple-peer**: WebRTC abstraction used mostly in client (not server)
- **SSL Certs**: Self-signed for dev, Let's Encrypt / Certbot for prod.

## Difference between Simple-Peer WebRTC server and the SignalR server
The WebRTC server is only responible for establishing P2P connections, while the SignalR server is responsible for tracking which users are in which voice channel.

**WebRTC Server is responsible for:**
* WebSocket connections for P2P
* Routing WebRTC singals (offers, answers, ICE candidates) between peers
* Managing `rooms` only for the purpose of knowing who to signal to
* IS NOT responsible for voice channel state for frontend UI updates

**SignalR is resposible for:**
* Tracking voice channel state for UI updates in frontend
* Broadcasting voice channel states

## How It All Works

### 1. **Server Setup**
The server runs on port 8090 with HTTPS/WSS support for secure connections. It maintains:
- **Rooms Map**: Tracks which users are in which voice channels
- **Clients Map**: Stores user information for each WebSocket connection

### 2. **Client Connection**
When a user joins a voice channel:

1. **Frontend** ([`WebRTCSignalingService.js`](../TetherClient/tether_client/src/services/WebRTCSignalingService.js)) connects to the WebRTC server via WebSocket
2. **Client** sends a `join-room` message with their userId and the channelId
3. **Server** notifies existing users in the room about the new user
4. **Server** sends the new user a list of existing users in the room
5. **Clients** exchange WebRTC signals through the server to establish P2P connections

### 3. **Message Types**

The server handles these message types:

- **`join-room`**: User joining a voice channel
- **`leave-room`**: User leaving a voice channel
- **`webrtc-signal`**: WebRTC signaling data (offers, answers, ICE candidates)

## Files

1. **server.js** is the primary server implementation
2. **package.json** contains Node.js dependencies
3. **Dockerfile** is the Docker configuration for production (not used in dev)
4. **certs/** is a directory for storing generated (self-signed) SSL certificates for development (not used in production)

## Primary Functionalities

### server.js
The main server file that:
- Sets up HTTPS server with SSL certificates
- Creates WebSocket server for real-time communication
- Manages rooms (voice channels) and client connections
- Routes signaling messages between peers

## Integration with Frontend

The frontend integrates with this server through [`WebRTCSignalingService.js`](../TetherClient/tether_client/src/services/WebRTCSignalingService.js):

## Voice Channels

1. **User clicks on voice channel** in the frontend
2. **Frontend calls** `handleJoinVoiceChannel()` which uses both:
   - SignalR (for UI state synchronization)
   - WebRTC service (for actual voice/video connection)
3. **WebRTC service**:
   - Gets user media (microphone/camera access)
   - Connects to WebRTC signaling server
   - Creates peer connections with other users
4. **Voice channel UI** ([`VoiceChannelView`](../TetherClient/tether_client/src/components/VoiceChannelView.jsx)) displays:
   - Connected participants
   - Audio/video controls
   - Camera feed

## Security

- **HTTPS/WSS**: All connections are encrypted
- **SSL Certificates**: 
  - Development: Self-signed certificates in `/certs`
  - Production: Let's Encrypt certificates at `/etc/ssl/`

## Running the Server

### Environment Configuration
The server automatically detects the environment:
- **Development**: Uses local certificates and localhost when started normally
- **Production**: Uses Let's Encrypt certificates and production domain when deployed using Dockerfile

## Common Operations

### Joining a Voice Channel
```
Client → WebRTC Server: "join-room" message
Server → Other Clients: "user-joined" notification
Server → New Client: "existing-users" list
Clients ↔ Server ↔ Clients: WebRTC signals exchange
Clients ↔ Clients: Direct P2P connection established
```

### Toggling Video
```
Client: Adds/removes video track from stream
Client → Peers: Renegotiates connection with new stream
UI: Updates to show/hide video
```

### Leaving a Voice Channel
```
Client → Server: "leave-room" message
Server → Other Clients: "user-left" notification
Client: Closes all peer connections
Client: Stops media tracks (camera/microphone)
```
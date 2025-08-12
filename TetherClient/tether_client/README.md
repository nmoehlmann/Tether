# Tether React Frontend

## Technologies Used

- **React**: JavaScript framework
- **Axios**: HTTP client used for calls made to REST API
- **SignalR**: WebSocket library used in conjunction with SignalR hubs in backend for real-time messaging and state management
- **Simple-Peer**: WebRTC library soley for voice/video chat
- **JWT-decode**: Token parsing for authentication and better UX
- **React Icons**: React icons are used instead of emojis
- **polyfills**: Used to make browser work with WebRTC server

## Overview

The React frontend is what the user sees and interacts with. The UI and overall design is inspired heavily by platforms like Discord and Slack.

## Architecture

The general architecture of the UI is centered around the Layout.jsx file. The pages are the highest level containers for everything else to be rendered.

1. **ServerSidebar:** Is the container for displaying the list of subscribed servers.

2. **ChannelsSidebar** Is the container for displaying channels for servers and direct-message-threads / group-chats for the home view.

3. **MainContent** Data rendered in the main-content-view is based on the server and channel selected (or if home is selected).

## Key Components Structure

### Pages (Main Layout Components)

1. **Layout.jsx** - The main application container that orchestrates:
   - Server/channel navigation state
   - WebSocket connections for real-time features
   - Voice channel management
   - Modal controls (Friends, Reports)

2. **ServerSidebar.jsx** - Left sidebar showing:
   - Home button (for DMs/Group chats)
   - User's joined servers
   - Create/Browse server buttons

3. **ChannelSidebar.jsx** - Second sidebar displaying:
   - Text/Voice channels (when in a server)
   - Direct messages and group chats (when in home view)
   - Voice channel participants with real-time updates

4. **MainContent.jsx** - Central content area showing:
   - Message lists for selected channel/DM/group
   - Message input
   - Voice channel view when in voice

### Authentication Components

- **Login.jsx** - User authentication form
- **Register.jsx** - New user registration
- **AuthContext.js** - Global authentication state management

### Communication Components

- **MessageList.jsx** - Displays messages with sender info and timestamps
- **MessageInput.jsx** - Text input for sending messages
- **VoiceChannelView.jsx** - Voice/video chat interface
- **VideoGrid.jsx** - Grid layout for video participants
- **AudioParticipantsList.jsx** - List view for audio-only participants

### Utility Components

- **UserAvatar.jsx** - User profile pictures with fallback initials
- **OnlineIndicator.jsx** - Shows user online/offline status
- **LogoLoadingSpinner.jsx** - Loading states with Tether logo
- **ConfirmationDialog.jsx** - Reusable confirmation modals

## State Management

### Context API

**AuthContext.js** provides global auth state

### Hooks

**useWebSocket** - Deals with SignalR connection
- isConnected,                    // Connection state
- signalRService,                 // Direct access to SignalR service
- getOnlineUsers,                 // Get online user list
- joinChannel,                    // Join text channel
- sendChannelMessage,             // Send channel message
- joinVoiceChannel,              // Join voice (SignalR side)
- setChannelMessageReceivedHandler // Set message handlers

**useSignalRVoiceState** - Manages voice channel state via SignalR
- voiceChannelUsers,     // Array of users in voice channels
- currentVoiceChannel,   // Current channel info {id, name}
- isConnecting,         // Connection loading state
- connectionError,      // Error message if any
- joinVoiceChannel,     // Join voice function (SignalR only)
- leaveVoiceChannel,    // Leave voice function (SignalR only)
- isInVoiceChannel      // Boolean if in voice

## Data Flow Examples

### Authentication Flow
1. User enters credentials in [`Login`](../TetherClient/tether_client/src/pages/Login.jsx) component
2. [`AccountService`](../TetherClient/tether_client/src/services/AccountService.js) sends auth request to API
3. JWT token stored in localStorage
4. [`AuthContext`](../TetherClient/tether_client/src/contexts/AuthContext.js) updates global state
5. App renders [`Layout`](../TetherClient/tether_client/src/pages/Layout.jsx) instead of Login

### Messaging Flow
1. User types in [`MessageInput`](../TetherClient/tether_client/src/components/MessageInput.jsx)
2. Component checks WebSocket connection status
3. If connected: Sends via SignalR for instant delivery
4. If not connected: Falls back to HTTP API
5. Recipients receive via WebSocket handlers
6. [`MessageList`](../TetherClient/tether_client/src/components/MessageList.jsx) updates automatically

### Voice Channel Flow (Dual System)
1. User clicks voice channel in [`ChannelSidebar`](../TetherClient/tether_client/src/pages/ChannelSidebar.jsx)
2. [`Layout`](../TetherClient/tether_client/src/pages/Layout.jsx) handles the click
3. [`VoiceChannelView`](../TetherClient/tether_client/src/components/VoiceChannelView.jsx) displays participants
4. Media streams exchanged via simple-peer

## Notable Implementation Details

1. **WebSocket Fallback**: Messages can be sent via HTTP if WebSocket disconnects
2. **Smart Channel IDs**: Prefixed with type (`dm-123`, `gc-456`) for easy routing
3. **Participant Deduplication**: Voice channel view carefully merges SignalR and WebRTC user lists
4. **Optimistic Updates**: UI updates immediately, then syncs with server
5. **Permission-based UI**: Admin/moderator features only shown to authorized users
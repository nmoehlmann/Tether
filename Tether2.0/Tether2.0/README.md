# Tether2.0 ASP.NET Core Server

## Overview

The Tether backend server is the REST API for the Tether application. It uses ASP.NET Core 9 and provides REST endpoints along with SignalR hubs for both real-time messaging and voice channel state tracking.

## Technologies Used

- **ASP.NET Core 9**: Framework for API
- **C#**: Programming lanuage
- **Npgsql**: Used as ORM for postgres database
- **SignalR**: Provides WebSocket hubs for real-time functionality
- **JWT**: Enables token generation and authentication
- **xUnit**: Used for testing backend REST API endpoints
- **fluent-assertions**: Makes assertion statements more readable

## Architecture

The general architecture follows a simple pattern:
1. **Controllers:** Provides the REST API endpoints for the client to send and receive HTTP requests.

2. **Services:** Handles any business logic for data being passed along or received from the database.

3. **Repositories:** Takes in data from service and makes SQL query request directly to PostgreSQL database.

## Core Components

### 1. **ChatHub.cs**

This is the heart of real-time functionality in Tether. It handles:

#### **Connection Management**
- Tracks online users using `_onlineUsers` dictionary
- Maps SignalR connection IDs to user IDs
- Handles connection/disconnection lifecycle

#### **Server Operations**
- **JoinServer**: Adds users to SignalR groups for the server and its channels
- **LeaveServer**: Removes users from server groups

#### **Messaging System**
- **SendMessage**: Handles real-time message delivery to channels
- **DeleteMessage**: Notifies channel members of message deletion
- **SendDirectMessage**: Facilitates private messaging between users

#### **Voice Channel State Management**
- **JoinVoiceChannel**: Tracks users in voice channels and broadcasts state changes
- **LeaveVoiceChannel**: Updates voice channel participant lists
- **UpdateStreamState**: Manages screen sharing state
- Maintains `_voiceChannelUsers` dictionary for voice channel tracking
- Sends two types of notifications:
  - To voice channel members (for WebRTC connections)
  - To all server members (for UI updates)

#### **Presence System**
- **BroadcastPresenceUpdate**: Sends user online/offline status to relevant servers
- Automatically handles presence when users connect/disconnect 

### 2. **Models**

#### **Account.cs**
```csharp
- Id
- Name
- Email
- Username
- Birthday
- Password
- ProfilePictureUrl (relative path to uploaded image in server)
```

#### **Server.cs**
```csharp
- Id
- Name
- OwnerId
- InviteOnly
- HeroImgUrl (relative path to uploaded image in server)
- IconImgUrl (relative path to uploaded image in server)
```

#### **ServerMember.cs**
```csharp
- Id
- UserId
- ServerId
- IsAdmin
- IsModerator
- JoinDate
```

#### **Channel.cs**
```csharp
- Id
- Server_id
- Name
- IsPrivate
- Type (channels are either "text" or "voice")
```

#### **Message.cs** - All messages have these basic properties
```csharp
- Id
- (ChannelId, GroupChatId, or DirectMessageThreadId)
- SenderId
- Content
- EmbedUrl
- EmbedType
- EmbedTitle
- SentAt
```

#### **Program.cs**
- Service registration and DI configuration
- CORS policy setup for cross-origin requests
- JWT authentication configuration
- SignalR setup with detailed logging

## Security Features

- **JWT Authentication**: Secure token-based auth
- **Authorization**: Role and policy-based access control
- **CORS**: Configured for frontend origin
- **Input Validation**: Model validation on all endpoints
- **SQL Injection Protection**: Entity Framework parameterized queries

## Image Upload System
- Profile pictures are uploaded and stored in `wwwroot/uploads/profile-pictures`
- Server images are uploaded and stored in `wwwroot/uploads/server-images`
- Images are sent from client and stored within appropriate properties in Postgres database as a relative URL from where they are stored on the server.

## Key Differences from WebRTC Server

While the WebRTC server handles peer-to-peer connection signaling, this server:
- Manages all persistent data (users, messages, servers)
- Handles authentication and authorization
- Maintains voice channel state
- Coordinates all non-P2P real-time features
- Provides REST APIs for all CRUD operations
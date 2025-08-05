using Microsoft.AspNetCore.SignalR;
using Tether2._0.Services;
using Tether2._0.Models;
using System.Collections.Concurrent;

namespace Tether2._0.Hubs
{
    public class ChatHub : Hub
    {
        private readonly ChannelMessagesService _channelMessagesService;
        private readonly GroupMessagesService _groupMessagesService;
        private readonly DirectMessagesService _directMessagesService;
        private readonly AccountsService _accountsService;
        private readonly ChannelsService _channelsService;

        // Idea is having hashset of connection ideas for each user since a user could have
        // multiple connection instances (two browser tabs open).
        // If user disconnects, a connectionid is provided by SignalR in which the connectionUserMap
        // provides quicker finding of users for that connectionid.

                                           //UserId and its ConnectionIds
        private static ConcurrentDictionary<int, HashSet<string>> _onlineUsers = new();
                                           //ConnectionId and its UserId
        private static ConcurrentDictionary<string, int> _connectionUserMap = new();

        // Voice channel tracking - maps voice channel ID to users in voice
        private static ConcurrentDictionary<int, HashSet<int>> _voiceChannelUsers = new();
        // Maps user ID to their current voice channel ID (if any)
        private static ConcurrentDictionary<int, int> _userCurrentVoiceChannel = new();

        public ChatHub(
            ChannelMessagesService channelMessagesService,
            GroupMessagesService groupMessagesService,
            DirectMessagesService directMessagesService,
            AccountsService accountsService,
            ChannelsService channelsService)
        {
            _channelMessagesService = channelMessagesService;
            _groupMessagesService = groupMessagesService;
            _directMessagesService = directMessagesService;
            _accountsService = accountsService;
            _channelsService = channelsService;
        }

        public async Task SetUserOnline(int userId)
        {
            // maps connection to user
            _connectionUserMap[Context.ConnectionId] = userId;
            
            // adds connection to users connection set
            _onlineUsers.AddOrUpdate(userId,
                // adds new hashset if user doesnt exist
                new HashSet<string> { Context.ConnectionId },
                // updates existing hashset if user exists instead
                (key, existingConnenctions) =>
                {
                    existingConnenctions.Add(Context.ConnectionId);
                    return existingConnenctions;
                });

            // add user to their personal group (for the sake of direct messages and notifications)
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user_{userId}");

            // broadcast to ALL clients that this user is now online
            // the string method is used in the frontend!
            await Clients.All.SendAsync("UserStatusChanged", userId, "online");
        }

        // Gets list of currently online users
        public async Task<List<int>> GetOnlineUsers()
        {
            var onlineUserIds = _onlineUsers.Keys.ToList();
            return onlineUserIds;
        }

        // Can use this to do things when user connects
        //public override async Task OnConnectedAsync()
        //{
        //    await base.OnConnectedAsync();
        //}

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            // Out keyword basically specifies the return key/value
            // get userid from connection
            if (_connectionUserMap.TryGetValue(Context.ConnectionId, out int userId))
            {
                // Handle voice channel disconnection
                if (_userCurrentVoiceChannel.TryGetValue(userId, out int voiceChannelId))
                {
                    await LeaveVoiceChannelInternal(userId, voiceChannelId);
                }

                // remove connection from user connection set
                // this method ultimately returns a bool, but modifies the variable "userConnections"
                if (_onlineUsers.TryGetValue(userId, out var userConnections))
                {
                    userConnections.Remove(Context.ConnectionId);

                    // if there are no more connections at all for that user, then they are offline!
                    if (userConnections.Count == 0)
                    {
                        /** these methods require some kind of variable to be modified as an argument,
                         So I pass in the placeholder "_" because I'm not going to use it.
                         **/ 
                        _onlineUsers.TryRemove(userId, out _); 

                        await Clients.All.SendAsync("UserStatusChanged", userId, "offline");
                    }
                }

                _connectionUserMap.TryRemove(Context.ConnectionId, out _);
            }

            await base.OnDisconnectedAsync(exception);
        }

        // Join a channel
        public async Task JoinChannel(int channelId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"channel_{channelId}");
        }

        // Leave a channel
        public async Task LeaveChannel(int channelId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"channel_{channelId}");
        }

        // Send channel message
        public async Task SendChannelMessage(int channelId, int senderId, string content)
        {
            var message = new ChannelMessage
            {
                ChannelId = channelId,
                SenderId = senderId,
                Content = content,
                SentAt = DateTime.UtcNow
            };

            var savedMessage = _channelMessagesService.CreateMessage(message);

            // Broadcast to all users in the channel - now with sender information
            await Clients.Group($"channel_{channelId}").SendAsync("ReceiveChannelMessage", savedMessage);
        }

        // ========== VOICE CHANNEL METHODS ==========

        // Join a voice channel
        public async Task JoinVoiceChannel(int voiceChannelId, int userId)
        {
            Console.WriteLine($"🎤 [SIGNALR] JoinVoiceChannel called: User {userId} -> Channel {voiceChannelId}");
            
            // Leave current voice channel if already in one
            if (_userCurrentVoiceChannel.TryGetValue(userId, out int currentChannelId))
            {
                await LeaveVoiceChannelInternal(userId, currentChannelId);
            }

            // Add user to voice channel
            _voiceChannelUsers.AddOrUpdate(voiceChannelId,
                new HashSet<int> { userId },
                (key, existingUsers) =>
                {
                    existingUsers.Add(userId);
                    return existingUsers;
                });

            // Track user's current voice channel
            _userCurrentVoiceChannel[userId] = voiceChannelId;

            // Add connection to voice channel group
            await Groups.AddToGroupAsync(Context.ConnectionId, $"voice_channel_{voiceChannelId}");

            // Get all users currently in the voice channel
            var usersInChannel = _voiceChannelUsers[voiceChannelId].ToList();

            // Get user account information for richer frontend display
            var userAccounts = _accountsService.GetUsersByIds(usersInChannel);

            // Get server ID for this voice channel
            var serverId = _channelsService.GetServerIdFromChannelId(voiceChannelId);

            // Create enriched voice channel update data
            var voiceChannelUpdate = new
            {
                VoiceChannelId = voiceChannelId,
                ServerId = serverId,
                UsersInChannel = usersInChannel,
                UserDetails = userAccounts.Select(user => new
                {
                    user.Id,
                    user.Name,
                    user.Username
                }).ToList(),
                Action = "join",
                UserId = userId,
                Timestamp = DateTime.UtcNow
            };

            // Notify users IN the voice channel (for WebRTC connections)
            await Clients.Group($"voice_channel_{voiceChannelId}").SendAsync("UserJoinedVoiceChannel", voiceChannelUpdate);

            // Notify ALL users in the server about voice channel state change (for UI updates)
            if (serverId > 0)
            {
                await Clients.Group($"server_voice_updates_{serverId}").SendAsync("VoiceChannelStateChanged", voiceChannelUpdate);
            }

            // Notify the joining user about all current participants
            await Clients.Caller.SendAsync("VoiceChannelParticipants", voiceChannelUpdate);
        }

        // Leave a voice channel
        public async Task LeaveVoiceChannel(int userId)
        {
            if (_userCurrentVoiceChannel.TryGetValue(userId, out int voiceChannelId))
            {
                await LeaveVoiceChannelInternal(userId, voiceChannelId);
            }
        }

        // Internal method to handle leaving voice channel
        private async Task LeaveVoiceChannelInternal(int userId, int voiceChannelId)
        {
            // Get server ID before removing user
            var serverId = _channelsService.GetServerIdFromChannelId(voiceChannelId);

            // Remove user from voice channel
            if (_voiceChannelUsers.TryGetValue(voiceChannelId, out var usersInChannel))
            {
                usersInChannel.Remove(userId);
                
                // If channel is now empty, remove it entirely
                if (usersInChannel.Count == 0)
                {
                    _voiceChannelUsers.TryRemove(voiceChannelId, out _);
                }
            }

            // Remove user's current voice channel tracking
            _userCurrentVoiceChannel.TryRemove(userId, out _);

            // Remove connection from voice channel group
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"voice_channel_{voiceChannelId}");

            // Get remaining users and their details
            var remainingUsers = usersInChannel?.ToList() ?? new List<int>();
            var userAccounts = remainingUsers.Any() ? _accountsService.GetUsersByIds(remainingUsers) : new List<Account>();

            // Create enriched voice channel update data
            var voiceChannelUpdate = new
            {
                VoiceChannelId = voiceChannelId,
                ServerId = serverId,
                UsersInChannel = remainingUsers,
                UserDetails = userAccounts.Select(user => new
                {
                    user.Id,
                    user.Name,
                    user.Username
                }).ToList(),
                Action = "leave",
                UserId = userId,
                Timestamp = DateTime.UtcNow
            };

            // Notify remaining users in the voice channel
            await Clients.Group($"voice_channel_{voiceChannelId}").SendAsync("UserLeftVoiceChannel", voiceChannelUpdate);

            // Notify ALL users in the server about voice channel state change (for UI updates)
            if (serverId > 0)
            {
                await Clients.Group($"server_voice_updates_{serverId}").SendAsync("VoiceChannelStateChanged", voiceChannelUpdate);
            }
        }

        // Join server for voice channel updates (call when user enters a server)
        public async Task JoinServerForVoiceUpdates(int serverId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"server_voice_updates_{serverId}");
        }

        // Leave server voice updates (call when user leaves a server)
        public async Task LeaveServerForVoiceUpdates(int serverId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"server_voice_updates_{serverId}");
        }

        // Get current voice channel state for a server
        public async Task<object> GetServerVoiceChannelState(int serverId)
        {
            var serverVoiceChannels = new List<object>();
            
            // Get all voice channels with active users
            foreach (var kvp in _voiceChannelUsers)
            {
                var voiceChannelId = kvp.Key;
                var usersInChannel = kvp.Value.ToList();
                
                if (usersInChannel.Any() && _channelsService.GetServerIdFromChannelId(voiceChannelId) == serverId)
                {
                    var userAccounts = _accountsService.GetUsersByIds(usersInChannel);
                    
                    serverVoiceChannels.Add(new
                    {
                        VoiceChannelId = voiceChannelId,
                        UsersInChannel = usersInChannel,
                        UserDetails = userAccounts.Select(user => new
                        {
                            user.Id,
                            user.Name,
                            user.Username
                        }).ToList(),
                        Timestamp = DateTime.UtcNow
                    });
                }
            }

            return new
            {
                ServerId = serverId,
                VoiceChannels = serverVoiceChannels,
                Timestamp = DateTime.UtcNow
            };
        }

        // Get users currently in a voice channel
        public async Task<List<int>> GetVoiceChannelUsers(int voiceChannelId)
        {
            if (_voiceChannelUsers.TryGetValue(voiceChannelId, out var users))
            {
                return users.ToList();
            }
            return new List<int>();
        }

        // ========== WEBRTC SIGNALING METHODS ==========

        // Send WebRTC offer
        public async Task SendOffer(int voiceChannelId, int fromUserId, int toUserId, object offer)
        {
            // Verify both users are in the same voice channel
            if (_voiceChannelUsers.TryGetValue(voiceChannelId, out var usersInChannel) &&
                usersInChannel.Contains(fromUserId) && usersInChannel.Contains(toUserId))
            {
                // Send offer to specific user
                await Clients.Group($"user_{toUserId}").SendAsync("ReceiveOffer", new
                {
                    FromUserId = fromUserId,
                    ToUserId = toUserId,
                    VoiceChannelId = voiceChannelId,
                    Offer = offer
                });
            }
        }

        // Send WebRTC answer
        public async Task SendAnswer(int voiceChannelId, int fromUserId, int toUserId, object answer)
        {
            // Verify both users are in the same voice channel
            if (_voiceChannelUsers.TryGetValue(voiceChannelId, out var usersInChannel) &&
                usersInChannel.Contains(fromUserId) && usersInChannel.Contains(toUserId))
            {
                // Send answer to specific user
                await Clients.Group($"user_{toUserId}").SendAsync("ReceiveAnswer", new
                {
                    FromUserId = fromUserId,
                    ToUserId = toUserId,
                    VoiceChannelId = voiceChannelId,
                    Answer = answer
                });
            }
        }

        // Send ICE candidate
        public async Task SendIceCandidate(int voiceChannelId, int fromUserId, int toUserId, object candidate)
        {
            // Verify both users are in the same voice channel
            if (_voiceChannelUsers.TryGetValue(voiceChannelId, out var usersInChannel) &&
                usersInChannel.Contains(fromUserId) && usersInChannel.Contains(toUserId))
            {
                // Send ICE candidate to specific user
                await Clients.Group($"user_{toUserId}").SendAsync("ReceiveIceCandidate", new
                {
                    FromUserId = fromUserId,
                    ToUserId = toUserId,
                    VoiceChannelId = voiceChannelId,
                    Candidate = candidate
                });
            }
        }

        // ========== EXISTING METHODS ==========

        // Join group chat
        public async Task JoinGroupChat(int groupChatId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"groupchat_{groupChatId}");
        }

        // Send group message
        public async Task SendGroupMessage(int groupChatId, int senderId, string content)
        {
            var message = new GroupMessage
            {
                GroupChatId = groupChatId,
                SenderId = senderId,
                Content = content,
                SentAt = DateTime.UtcNow
            };

            var savedMessage = _groupMessagesService.CreateMessage(message);

            // Broadcast to all users in the group chat - now with sender information
            await Clients.Group($"groupchat_{groupChatId}").SendAsync("ReceiveGroupMessage", savedMessage);
        }

        // Join direct message thread
        public async Task JoinDirectMessageThread(int threadId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"thread_{threadId}");
        }

        // Send direct message
        public async Task SendDirectMessage(int threadId, int senderId, string content)
        {
            var message = new DirectMessage
            {
                ThreadId = threadId,
                SenderId = senderId,
                Content = content,
                SentAt = DateTime.UtcNow
            };

            var savedMessage = _directMessagesService.CreateMessage(message);

            // Broadcast to all users in the thread - now with sender information
            await Clients.Group($"thread_{threadId}").SendAsync("ReceiveDirectMessage", savedMessage);
        }
    }
}
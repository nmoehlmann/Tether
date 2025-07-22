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

        // Idea is having hashset of connection ideas for each user since a user could have
        // multiple connection instances (two browser tabs open).
        // If user disconnects, a connectionid is provided by SignalR in which the connectionUserMap
        // provides quicker finding of users for that connectionid.

                                           //UserId and its ConnectionIds
        private static ConcurrentDictionary<int, HashSet<string>> _onlineUsers = new();
                                           //ConnectionId and its UserId
        private static ConcurrentDictionary<string, int> _connectionUserMap = new();

        public ChatHub(
            ChannelMessagesService channelMessagesService,
            GroupMessagesService groupMessagesService,
            DirectMessagesService directMessagesService)
        {
            _channelMessagesService = channelMessagesService;
            _groupMessagesService = groupMessagesService;
            _directMessagesService = directMessagesService;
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

            // Broadcast to all users in the channel
            await Clients.Group($"channel_{channelId}").SendAsync("ReceiveChannelMessage", savedMessage);
        }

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

            await Clients.Group($"thread_{threadId}").SendAsync("ReceiveDirectMessage", savedMessage);
        }
    }
}
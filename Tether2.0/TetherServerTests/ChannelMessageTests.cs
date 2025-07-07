using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using System;
using System.Collections.Generic;
using System.Net.Http.Json;
using System.Threading.Tasks;
using Tether2._0.Models;
using Xunit;

namespace TetherServerTests
{
    public class ChannelMessageTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public ChannelMessageTests(WebApplicationFactory<Tether2._0.Program> factory)
        {
            _client = factory.CreateClient();
        }

        private async Task<int> CreateServerAsync()
        {
            var server = new Server
            {
                Name = "Test Server " + Guid.NewGuid(),
                InviteOnly = false
            };
            var res = await _client.PostAsJsonAsync("api/servers", server);
            res.EnsureSuccessStatusCode();
            var created = await res.Content.ReadFromJsonAsync<Server>();
            return created.Id;
        }

        private async Task<int> CreateAccountAsync()
        {
            var unique = Guid.NewGuid();
            var account = new Account
            {
                Name = "Test User",
                Username = $"user_{unique}",
                Email = $"user_{unique}@test.com",
                Birthday = "1990-01-01",
                Password = "password"
            };
            var response = await _client.PostAsJsonAsync("api/account", account);
            response.EnsureSuccessStatusCode();
            var created = await response.Content.ReadFromJsonAsync<Account>();
            return created.Id;
        }

        private async Task<int> CreateChannelAsync(int serverId)
        {
            var channel = new Channel
            {
                Server_id = serverId,
                Name = "Test Channel " + Guid.NewGuid(),
                IsPrivate = false
            };
            var res = await _client.PostAsJsonAsync("api/channels", channel);
            res.EnsureSuccessStatusCode();
            var created = await res.Content.ReadFromJsonAsync<Channel>();
            return created.Id;
        }

        private async Task<ChannelMessage> CreateMessageAsync(int channelId, int senderId, string content = "Hello!", string embedUrl = null, string embedType = null, string embedTitle = null)
        {
            var message = new ChannelMessage
            {
                ChannelId = channelId,
                SenderId = senderId,
                Content = content,
                EmbedUrl = embedUrl,
                EmbedType = embedType,
                EmbedTitle = embedTitle,
                SentAt = DateTime.UtcNow
            };
            var res = await _client.PostAsJsonAsync("api/channelmessages", message);
            res.EnsureSuccessStatusCode();
            return await res.Content.ReadFromJsonAsync<ChannelMessage>();
        }

        [Fact]
        public async Task CreateMessage_ValidData_ReturnsOk()
        {
            int serverId = 0, channelId = 0, senderId = 0, messageId = 0;
            try
            {
                serverId = await CreateServerAsync();
                channelId = await CreateChannelAsync(serverId);
                senderId = await CreateAccountAsync();

                var message = await CreateMessageAsync(channelId, senderId, "Test message", "https://youtu.be/test", "youtube", "Test Video");
                message.Should().NotBeNull();
                message.Content.Should().Be("Test message");
                message.EmbedUrl.Should().Be("https://youtu.be/test");
                message.EmbedType.Should().Be("youtube");
                message.EmbedTitle.Should().Be("Test Video");
                message.ChannelId.Should().Be(channelId);
                message.SenderId.Should().Be(senderId);
                messageId = message.Id;
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/channelmessages/{messageId}");
                if (channelId != 0)
                    await _client.DeleteAsync($"api/channels/{channelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (senderId != 0)
                    await _client.DeleteAsync($"api/account/{senderId}");
            }
        }

        [Fact]
        public async Task GetMessageById_ValidId_ReturnsOk()
        {
            int serverId = 0, channelId = 0, senderId = 0, messageId = 0;
            try
            {
                serverId = await CreateServerAsync();
                channelId = await CreateChannelAsync(serverId);
                senderId = await CreateAccountAsync();
                var message = await CreateMessageAsync(channelId, senderId);
                messageId = message.Id;

                var response = await _client.GetAsync($"api/channelmessages/{messageId}");
                response.EnsureSuccessStatusCode();

                var fetched = await response.Content.ReadFromJsonAsync<ChannelMessage>();
                fetched.Should().NotBeNull();
                fetched.Id.Should().Be(messageId);
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/channelmessages/{messageId}");
                if (channelId != 0)
                    await _client.DeleteAsync($"api/channels/{channelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (senderId != 0)
                    await _client.DeleteAsync($"api/account/{senderId}");
            }
        }

        [Fact]
        public async Task GetMessagesForChannel_ReturnsOk()
        {
            int serverId = 0, channelId = 0, senderId = 0, messageId = 0;
            try
            {
                serverId = await CreateServerAsync();
                channelId = await CreateChannelAsync(serverId);
                senderId = await CreateAccountAsync();
                var message = await CreateMessageAsync(channelId, senderId);
                messageId = message.Id;

                var response = await _client.GetAsync($"api/channelmessages/channel/{channelId}");
                response.EnsureSuccessStatusCode();

                var messages = await response.Content.ReadFromJsonAsync<IEnumerable<ChannelMessage>>();
                messages.Should().NotBeNull();
                messages.Should().Contain(m => m.Id == messageId);
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/channelmessages/{messageId}");
                if (channelId != 0)
                    await _client.DeleteAsync($"api/channels/{channelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (senderId != 0)
                    await _client.DeleteAsync($"api/account/{senderId}");
            }
        }

        [Fact]
        public async Task UpdateMessage_ValidData_ReturnsOk()
        {
            int serverId = 0, channelId = 0, senderId = 0, messageId = 0;
            try
            {
                serverId = await CreateServerAsync();
                channelId = await CreateChannelAsync(serverId);
                senderId = await CreateAccountAsync();
                var message = await CreateMessageAsync(channelId, senderId);
                messageId = message.Id;

                var update = new ChannelMessage
                {
                    Id = messageId,
                    ChannelId = channelId,
                    SenderId = senderId,
                    Content = "Updated content",
                    EmbedUrl = "https://imgur.com/test.png",
                    EmbedType = "image",
                    EmbedTitle = "Test Image",
                    SentAt = message.SentAt
                };
                var response = await _client.PutAsJsonAsync($"api/channelmessages/{messageId}", update);
                response.EnsureSuccessStatusCode();

                var updated = await response.Content.ReadFromJsonAsync<ChannelMessage>();
                updated.Should().NotBeNull();
                updated.Content.Should().Be("Updated content");
                updated.EmbedType.Should().Be("image");
                updated.EmbedUrl.Should().Be("https://imgur.com/test.png");
                updated.EmbedTitle.Should().Be("Test Image");
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/channelmessages/{messageId}");
                if (channelId != 0)
                    await _client.DeleteAsync($"api/channels/{channelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (senderId != 0)
                    await _client.DeleteAsync($"api/account/{senderId}");
            }
        }

        [Fact]
        public async Task DeleteMessage_ValidId_ReturnsOk()
        {
            int serverId = 0, channelId = 0, senderId = 0, messageId = 0;
            try
            {
                serverId = await CreateServerAsync();
                channelId = await CreateChannelAsync(serverId);
                senderId = await CreateAccountAsync();
                var message = await CreateMessageAsync(channelId, senderId);
                messageId = message.Id;

                var response = await _client.DeleteAsync($"api/channelmessages/{messageId}");
                response.EnsureSuccessStatusCode();
            }
            finally
            {
                if (channelId != 0)
                    await _client.DeleteAsync($"api/channels/{channelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (senderId != 0)
                    await _client.DeleteAsync($"api/account/{senderId}");
            }
        }
    }
}
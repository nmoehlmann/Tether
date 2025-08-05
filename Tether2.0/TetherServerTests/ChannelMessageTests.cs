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
    public class ChannelMessageTests : BaseTestClass
    {
        public ChannelMessageTests(WebApplicationFactory<Tether2._0.Program> factory) : base(factory)
        {
        }

        private async Task<ChannelMessage> CreateMessageAsync(int channelId, int senderId, string content = "Hello!", string? embedUrl = null, string? embedType = null, string? embedTitle = null)
        {
            var message = new ChannelMessage
            {
                ChannelId = channelId,
                SenderId = senderId,
                Content = content,
                EmbedUrl = embedUrl,
                EmbedType = embedType,
                EmbedTitle = embedTitle,
            };
            var res = await _client.PostAsJsonAsync("api/channelmessages", message);
            res.EnsureSuccessStatusCode();
            return await res.Content.ReadFromJsonAsync<ChannelMessage>() ?? throw new InvalidOperationException("Failed to create message");
        }

        [Fact]
        public async Task CreateMessage_ValidData_ReturnsOk()
        {
            int serverId = 0, channelId = 0, senderId = 0, messageId = 0, serverOwnerId = 0;
            string? token = null;
            try
            {
                // Create authenticated user to own the server
                var (serverOwnerIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                serverOwnerId = serverOwnerIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                var channel = await CreateChannelAsync(serverId);
                channelId = channel.Id;
                senderId = await CreateAccountAsync(); // Create separate user to send message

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
                await CleanupAsync(serverId, serverOwnerId, channelId, token: token);
                if (senderId != 0 && senderId != serverOwnerId)
                    await CleanupAsync(userId: senderId);
            }
        }

        [Fact]
        public async Task GetMessageById_ValidId_ReturnsOk()
        {
            int serverId = 0, channelId = 0, senderId = 0, messageId = 0, serverOwnerId = 0;
            string? token = null;
            try
            {
                var (serverOwnerIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                serverOwnerId = serverOwnerIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                var channel = await CreateChannelAsync(serverId);
                channelId = channel.Id;
                senderId = await CreateAccountAsync();
                var message = await CreateMessageAsync(channelId, senderId);
                messageId = message.Id;

                var response = await _client.GetAsync($"api/channelmessages/{messageId}");
                response.EnsureSuccessStatusCode();

                var fetched = await response.Content.ReadFromJsonAsync<ChannelMessage>();
                fetched.Should().NotBeNull();
                fetched!.Id.Should().Be(messageId);
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/channelmessages/{messageId}");
                await CleanupAsync(serverId, serverOwnerId, channelId, token: token);
                if (senderId != 0 && senderId != serverOwnerId)
                    await CleanupAsync(userId: senderId);
            }
        }

        [Fact]
        public async Task GetMessagesForChannel_ReturnsOk()
        {
            int serverId = 0, channelId = 0, senderId = 0, messageId = 0, serverOwnerId = 0;
            string? token = null;
            try
            {
                var (serverOwnerIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                serverOwnerId = serverOwnerIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                var channel = await CreateChannelAsync(serverId);
                channelId = channel.Id;
                senderId = await CreateAccountAsync();
                var message = await CreateMessageAsync(channelId, senderId);
                messageId = message.Id;

                var response = await _client.GetAsync($"api/channelmessages/channel/{channelId}");
                response.EnsureSuccessStatusCode();

                var messages = await response.Content.ReadFromJsonAsync<IEnumerable<ChannelMessage>>();
                messages.Should().NotBeNull();
                messages!.Should().Contain(m => m.Id == messageId);
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/channelmessages/{messageId}");
                await CleanupAsync(serverId, serverOwnerId, channelId, token: token);
                if (senderId != 0 && senderId != serverOwnerId)
                    await CleanupAsync(userId: senderId);
            }
        }

        [Fact]
        public async Task UpdateMessage_ValidData_ReturnsOk()
        {
            int serverId = 0, channelId = 0, senderId = 0, messageId = 0, serverOwnerId = 0;
            string? token = null;
            try
            {
                var (serverOwnerIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                serverOwnerId = serverOwnerIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                var channel = await CreateChannelAsync(serverId);
                channelId = channel.Id;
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
                updated!.Content.Should().Be("Updated content");
                updated.EmbedType.Should().Be("image");
                updated.EmbedUrl.Should().Be("https://imgur.com/test.png");
                updated.EmbedTitle.Should().Be("Test Image");
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/channelmessages/{messageId}");
                await CleanupAsync(serverId, serverOwnerId, channelId, token: token);
                if (senderId != 0 && senderId != serverOwnerId)
                    await CleanupAsync(userId: senderId);
            }
        }

        [Fact]
        public async Task DeleteMessage_ValidId_ReturnsOk()
        {
            int serverId = 0, channelId = 0, senderId = 0, messageId = 0, serverOwnerId = 0;
            string? token = null;
            try
            {
                var (serverOwnerIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                serverOwnerId = serverOwnerIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                var channel = await CreateChannelAsync(serverId);
                channelId = channel.Id;
                senderId = await CreateAccountAsync();
                var message = await CreateMessageAsync(channelId, senderId);
                messageId = message.Id;

                var response = await _client.DeleteAsync($"api/channelmessages/{messageId}");
                response.EnsureSuccessStatusCode();
                
                // Message deleted successfully, don't try to delete it in cleanup
                messageId = 0;
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/channelmessages/{messageId}");
                await CleanupAsync(serverId, serverOwnerId, channelId, token: token);
                if (senderId != 0 && senderId != serverOwnerId)
                    await CleanupAsync(userId: senderId);
            }
        }
    }
}
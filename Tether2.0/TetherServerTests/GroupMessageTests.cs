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
    public class GroupMessageTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public GroupMessageTests(WebApplicationFactory<Tether2._0.Program> factory)
        {
            _client = factory.CreateClient();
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

        private async Task<int> CreateGroupChatAsync()
        {
            var chat = new GroupChat
            {
                Name = "Test GroupChat " + Guid.NewGuid()
            };
            var response = await _client.PostAsJsonAsync("api/groupchats", chat);
            response.EnsureSuccessStatusCode();
            var created = await response.Content.ReadFromJsonAsync<GroupChat>();
            return created.Id;
        }

        private async Task<GroupMessage> CreateMessageAsync(int groupChatId, int senderId, string content = "Hello!", string embedUrl = null, string embedType = null, string embedTitle = null)
        {
            var message = new GroupMessage
            {
                GroupChatId = groupChatId,
                SenderId = senderId,
                Content = content,
                EmbedUrl = embedUrl,
                EmbedType = embedType,
                EmbedTitle = embedTitle,
                SentAt = DateTime.UtcNow
            };
            var res = await _client.PostAsJsonAsync("api/groupmessages", message);
            res.EnsureSuccessStatusCode();
            return await res.Content.ReadFromJsonAsync<GroupMessage>();
        }

        [Fact]
        public async Task CreateMessage_ValidData_ReturnsOk()
        {
            int groupChatId = 0, senderId = 0, messageId = 0;
            try
            {
                groupChatId = await CreateGroupChatAsync();
                senderId = await CreateAccountAsync();

                var message = await CreateMessageAsync(groupChatId, senderId, "Test group message", "https://youtu.be/test", "youtube", "Test Video");
                message.Should().NotBeNull();
                message.Content.Should().Be("Test group message");
                message.EmbedUrl.Should().Be("https://youtu.be/test");
                message.EmbedType.Should().Be("youtube");
                message.EmbedTitle.Should().Be("Test Video");
                message.GroupChatId.Should().Be(groupChatId);
                message.SenderId.Should().Be(senderId);
                messageId = message.Id;
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/groupmessages/{messageId}");
                if (groupChatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{groupChatId}");
                if (senderId != 0)
                    await _client.DeleteAsync($"api/account/{senderId}");
            }
        }

        [Fact]
        public async Task GetMessageById_ValidId_ReturnsOk()
        {
            int groupChatId = 0, senderId = 0, messageId = 0;
            try
            {
                groupChatId = await CreateGroupChatAsync();
                senderId = await CreateAccountAsync();
                var message = await CreateMessageAsync(groupChatId, senderId, "Test", "https://imgur.com/test.png", "image", "Test Image");
                messageId = message.Id;

                var response = await _client.GetAsync($"api/groupmessages/{messageId}");
                response.EnsureSuccessStatusCode();

                var fetched = await response.Content.ReadFromJsonAsync<GroupMessage>();
                fetched.Should().NotBeNull();
                fetched.Id.Should().Be(messageId);
                fetched.EmbedUrl.Should().Be("https://imgur.com/test.png");
                fetched.EmbedType.Should().Be("image");
                fetched.EmbedTitle.Should().Be("Test Image");
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/groupmessages/{messageId}");
                if (groupChatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{groupChatId}");
                if (senderId != 0)
                    await _client.DeleteAsync($"api/account/{senderId}");
            }
        }

        [Fact]
        public async Task GetMessagesForGroupChat_ReturnsOk()
        {
            int groupChatId = 0, senderId = 0, messageId = 0;
            try
            {
                groupChatId = await CreateGroupChatAsync();
                senderId = await CreateAccountAsync();
                var message = await CreateMessageAsync(groupChatId, senderId, "Test", "https://imgur.com/test.png", "image", "Test Image");
                messageId = message.Id;

                var response = await _client.GetAsync($"api/groupmessages/groupchat/{groupChatId}");
                response.EnsureSuccessStatusCode();

                var messages = await response.Content.ReadFromJsonAsync<IEnumerable<GroupMessage>>();
                messages.Should().NotBeNull();
                messages.Should().Contain(m => m.Id == messageId && m.EmbedType == "image");
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/groupmessages/{messageId}");
                if (groupChatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{groupChatId}");
                if (senderId != 0)
                    await _client.DeleteAsync($"api/account/{senderId}");
            }
        }

        [Fact]
        public async Task UpdateMessage_ValidData_ReturnsOk()
        {
            int groupChatId = 0, senderId = 0, messageId = 0;
            try
            {
                groupChatId = await CreateGroupChatAsync();
                senderId = await CreateAccountAsync();
                var message = await CreateMessageAsync(groupChatId, senderId, "Initial", "https://imgur.com/old.png", "image", "Old Image");
                messageId = message.Id;

                var update = new GroupMessage
                {
                    Id = messageId,
                    GroupChatId = groupChatId,
                    SenderId = senderId,
                    Content = "Updated content",
                    EmbedUrl = "https://imgur.com/new.png",
                    EmbedType = "image",
                    EmbedTitle = "New Image",
                    SentAt = message.SentAt
                };
                var response = await _client.PutAsJsonAsync($"api/groupmessages/{messageId}", update);
                response.EnsureSuccessStatusCode();

                var updated = await response.Content.ReadFromJsonAsync<GroupMessage>();
                updated.Should().NotBeNull();
                updated.Content.Should().Be("Updated content");
                updated.EmbedUrl.Should().Be("https://imgur.com/new.png");
                updated.EmbedTitle.Should().Be("New Image");
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/groupmessages/{messageId}");
                if (groupChatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{groupChatId}");
                if (senderId != 0)
                    await _client.DeleteAsync($"api/account/{senderId}");
            }
        }

        [Fact]
        public async Task DeleteMessage_ValidId_ReturnsOk()
        {
            int groupChatId = 0, senderId = 0, messageId = 0;
            try
            {
                groupChatId = await CreateGroupChatAsync();
                senderId = await CreateAccountAsync();
                var message = await CreateMessageAsync(groupChatId, senderId);
                messageId = message.Id;

                var response = await _client.DeleteAsync($"api/groupmessages/{messageId}");
                response.EnsureSuccessStatusCode();
            }
            finally
            {
                if (groupChatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{groupChatId}");
                if (senderId != 0)
                    await _client.DeleteAsync($"api/account/{senderId}");
            }
        }
    }
}
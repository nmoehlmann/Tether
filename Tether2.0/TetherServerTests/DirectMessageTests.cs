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
    public class DirectMessagesTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public DirectMessagesTests(WebApplicationFactory<Tether2._0.Program> factory)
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

        private async Task<int> CreateThreadAsync(int userOneId, int userTwoId)
        {
            var thread = new DirectMessageThread
            {
                UserOneId = userOneId,
                UserTwoId = userTwoId
            };
            var response = await _client.PostAsJsonAsync("api/directmessagethreads", thread);
            response.EnsureSuccessStatusCode();
            var created = await response.Content.ReadFromJsonAsync<DirectMessageThread>();
            return created.Id;
        }

        private async Task<DirectMessage> CreateMessageAsync(int threadId, int senderId, string content = "Hello!", string embedUrl = null, string embedType = null, string embedTitle = null)
        {
            var message = new DirectMessage
            {
                ThreadId = threadId,
                SenderId = senderId,
                Content = content,
                EmbedUrl = embedUrl,
                EmbedType = embedType,
                EmbedTitle = embedTitle,
                SentAt = DateTime.UtcNow
            };
            var res = await _client.PostAsJsonAsync("api/directmessages", message);
            res.EnsureSuccessStatusCode();
            return await res.Content.ReadFromJsonAsync<DirectMessage>();
        }

        [Fact]
        public async Task CreateMessage_ValidData_ReturnsOk()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0, messageId = 0;
            try
            {
                userOneId = await CreateAccountAsync();
                userTwoId = await CreateAccountAsync();
                threadId = await CreateThreadAsync(userOneId, userTwoId);

                var message = await CreateMessageAsync(threadId, userOneId, "Test DM", "https://youtu.be/test", "youtube", "Test Video");
                message.Should().NotBeNull();
                message.Content.Should().Be("Test DM");
                message.EmbedUrl.Should().Be("https://youtu.be/test");
                message.EmbedType.Should().Be("youtube");
                message.EmbedTitle.Should().Be("Test Video");
                message.ThreadId.Should().Be(threadId);
                message.SenderId.Should().Be(userOneId);
                messageId = message.Id;
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/directmessages/{messageId}");
                if (threadId != 0)
                    await _client.DeleteAsync($"api/directmessagethreads/{threadId}");
                if (userOneId != 0)
                    await _client.DeleteAsync($"api/account/{userOneId}");
                if (userTwoId != 0)
                    await _client.DeleteAsync($"api/account/{userTwoId}");
            }
        }

        [Fact]
        public async Task GetMessageById_ValidId_ReturnsOk()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0, messageId = 0;
            try
            {
                userOneId = await CreateAccountAsync();
                userTwoId = await CreateAccountAsync();
                threadId = await CreateThreadAsync(userOneId, userTwoId);
                var message = await CreateMessageAsync(threadId, userOneId, "Test", "https://imgur.com/test.png", "image", "Test Image");
                messageId = message.Id;

                var response = await _client.GetAsync($"api/directmessages/{messageId}");
                response.EnsureSuccessStatusCode();

                var fetched = await response.Content.ReadFromJsonAsync<DirectMessage>();
                fetched.Should().NotBeNull();
                fetched.Id.Should().Be(messageId);
                fetched.EmbedUrl.Should().Be("https://imgur.com/test.png");
                fetched.EmbedType.Should().Be("image");
                fetched.EmbedTitle.Should().Be("Test Image");
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/directmessages/{messageId}");
                if (threadId != 0)
                    await _client.DeleteAsync($"api/directmessagethreads/{threadId}");
                if (userOneId != 0)
                    await _client.DeleteAsync($"api/account/{userOneId}");
                if (userTwoId != 0)
                    await _client.DeleteAsync($"api/account/{userTwoId}");
            }
        }

        [Fact]
        public async Task GetMessagesForThread_ReturnsOk()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0, messageId = 0;
            try
            {
                userOneId = await CreateAccountAsync();
                userTwoId = await CreateAccountAsync();
                threadId = await CreateThreadAsync(userOneId, userTwoId);
                var message = await CreateMessageAsync(threadId, userOneId, "Test", "https://imgur.com/test.png", "image", "Test Image");
                messageId = message.Id;

                var response = await _client.GetAsync($"api/directmessages/thread/{threadId}");
                response.EnsureSuccessStatusCode();

                var messages = await response.Content.ReadFromJsonAsync<IEnumerable<DirectMessage>>();
                messages.Should().NotBeNull();
                messages.Should().Contain(m => m.Id == messageId && m.EmbedType == "image");
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/directmessages/{messageId}");
                if (threadId != 0)
                    await _client.DeleteAsync($"api/directmessagethreads/{threadId}");
                if (userOneId != 0)
                    await _client.DeleteAsync($"api/account/{userOneId}");
                if (userTwoId != 0)
                    await _client.DeleteAsync($"api/account/{userTwoId}");
            }
        }

        [Fact]
        public async Task UpdateMessage_ValidData_ReturnsOk()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0, messageId = 0;
            try
            {
                userOneId = await CreateAccountAsync();
                userTwoId = await CreateAccountAsync();
                threadId = await CreateThreadAsync(userOneId, userTwoId);
                var message = await CreateMessageAsync(threadId, userOneId, "Initial", "https://imgur.com/old.png", "image", "Old Image");
                messageId = message.Id;

                var update = new DirectMessage
                {
                    Id = messageId,
                    ThreadId = threadId,
                    SenderId = userOneId,
                    Content = "Updated content",
                    EmbedUrl = "https://imgur.com/new.png",
                    EmbedType = "image",
                    EmbedTitle = "New Image",
                    SentAt = message.SentAt
                };
                var response = await _client.PutAsJsonAsync($"api/directmessages/{messageId}", update);
                response.EnsureSuccessStatusCode();

                var updated = await response.Content.ReadFromJsonAsync<DirectMessage>();
                updated.Should().NotBeNull();
                updated.Content.Should().Be("Updated content");
                updated.EmbedUrl.Should().Be("https://imgur.com/new.png");
                updated.EmbedTitle.Should().Be("New Image");
            }
            finally
            {
                if (messageId != 0)
                    await _client.DeleteAsync($"api/directmessages/{messageId}");
                if (threadId != 0)
                    await _client.DeleteAsync($"api/directmessagethreads/{threadId}");
                if (userOneId != 0)
                    await _client.DeleteAsync($"api/account/{userOneId}");
                if (userTwoId != 0)
                    await _client.DeleteAsync($"api/account/{userTwoId}");
            }
        }

        [Fact]
        public async Task DeleteMessage_ValidId_ReturnsOk()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0, messageId = 0;
            try
            {
                userOneId = await CreateAccountAsync();
                userTwoId = await CreateAccountAsync();
                threadId = await CreateThreadAsync(userOneId, userTwoId);
                var message = await CreateMessageAsync(threadId, userOneId);
                messageId = message.Id;

                var response = await _client.DeleteAsync($"api/directmessages/{messageId}");
                response.EnsureSuccessStatusCode();
            }
            finally
            {
                if (threadId != 0)
                    await _client.DeleteAsync($"api/directmessagethreads/{threadId}");
                if (userOneId != 0)
                    await _client.DeleteAsync($"api/account/{userOneId}");
                if (userTwoId != 0)
                    await _client.DeleteAsync($"api/account/{userTwoId}");
            }
        }
    }
}
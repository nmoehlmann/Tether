using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using System;
using System.Collections.Generic;
using System.Linq;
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

        private async Task<AuthenticationResponse> AuthenticateAsync(string username, string password)
        {
            var loginRequest = new LoginRequest { Username = username, Password = password };
            var response = await _client.PostAsJsonAsync("api/account/authenticate", loginRequest);
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadFromJsonAsync<AuthenticationResponse>();
        }

        private async Task<int> CreateAccountAsync(string? customUsername = null)
        {
            var unique = Guid.NewGuid();
            var username = customUsername ?? $"user_{unique}";
            var account = new Account
            {
                Name = "Test User",
                Username = username,
                Email = $"user_{unique}@test.com",
                Birthday = "1990-01-01",
                Password = "password"
            };
            var response = await _client.PostAsJsonAsync("api/account", account);
            response.EnsureSuccessStatusCode();
            var created = await response.Content.ReadFromJsonAsync<Account>();
            return created.Id;
        }

        private async Task<int> CreateThreadAsync(int userOneId, int userTwoId, string token)
        {
            var thread = new DirectMessageThread
            {
                UserOneId = userOneId,
                UserTwoId = userTwoId
            };
            
            _client.DefaultRequestHeaders.Authorization = 
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);
            
            var response = await _client.PostAsJsonAsync("api/directmessagethreads", thread);
            response.EnsureSuccessStatusCode();
            var created = await response.Content.ReadFromJsonAsync<DirectMessageThread>();
            return created.Id;
        }

        private async Task<DirectMessage> CreateMessageAsync(int threadId, int senderId, string token, string content = "Hello!", string embedUrl = null, string embedType = null, string embedTitle = null)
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
            
            _client.DefaultRequestHeaders.Authorization = 
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);
            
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
                var unique = Guid.NewGuid();
                var username1 = $"user1_{unique}";
                var username2 = $"user2_{unique}";
                
                userOneId = await CreateAccountAsync(username1);
                userTwoId = await CreateAccountAsync(username2);

                // Authenticate as user one
                var auth = await AuthenticateAsync(username1, "password");
                
                threadId = await CreateThreadAsync(userOneId, userTwoId, auth.Token);

                var message = await CreateMessageAsync(threadId, userOneId, auth.Token, "Test DM", "https://youtu.be/test", "youtube", "Test Video");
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
                _client.DefaultRequestHeaders.Authorization = null;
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
                var unique = Guid.NewGuid();
                var username1 = $"user1_{unique}";
                var username2 = $"user2_{unique}";
                
                userOneId = await CreateAccountAsync(username1);
                userTwoId = await CreateAccountAsync(username2);

                // Authenticate as user one
                var auth = await AuthenticateAsync(username1, "password");
                
                threadId = await CreateThreadAsync(userOneId, userTwoId, auth.Token);
                var message = await CreateMessageAsync(threadId, userOneId, auth.Token, "Test", "https://imgur.com/test.png", "image", "Test Image");
                messageId = message.Id;

                _client.DefaultRequestHeaders.Authorization = 
                    new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", auth.Token);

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
                _client.DefaultRequestHeaders.Authorization = null;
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
        public async Task GetMessagesForThread_ReturnsOk_WithSenderInfo()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0, messageId = 0;
            try
            {
                var unique = Guid.NewGuid();
                var username1 = $"user1_{unique}";
                var username2 = $"user2_{unique}";
                
                userOneId = await CreateAccountAsync(username1);
                userTwoId = await CreateAccountAsync(username2);

                // Authenticate as user one
                var auth = await AuthenticateAsync(username1, "password");
                
                threadId = await CreateThreadAsync(userOneId, userTwoId, auth.Token);
                var message = await CreateMessageAsync(threadId, userOneId, auth.Token, "Test", "https://imgur.com/test.png", "image", "Test Image");
                messageId = message.Id;

                _client.DefaultRequestHeaders.Authorization = 
                    new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", auth.Token);

                var response = await _client.GetAsync($"api/directmessages/thread/{threadId}");
                response.EnsureSuccessStatusCode();

                var messages = await response.Content.ReadFromJsonAsync<IEnumerable<DirectMessageWithSender>>();
                messages.Should().NotBeNull();
                
                var messageWithSender = messages.FirstOrDefault(m => m.Id == messageId);
                messageWithSender.Should().NotBeNull();
                messageWithSender.EmbedType.Should().Be("image");
                messageWithSender.Sender.Should().NotBeNull();
                messageWithSender.Sender.Id.Should().Be(userOneId);
                messageWithSender.Sender.Username.Should().Be(username1);
                messageWithSender.Sender.Password.Should().BeNull(); // Password should not be included
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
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
                var unique = Guid.NewGuid();
                var username1 = $"user1_{unique}";
                var username2 = $"user2_{unique}";
                
                userOneId = await CreateAccountAsync(username1);
                userTwoId = await CreateAccountAsync(username2);

                // Authenticate as user one
                var auth = await AuthenticateAsync(username1, "password");
                
                threadId = await CreateThreadAsync(userOneId, userTwoId, auth.Token);
                var message = await CreateMessageAsync(threadId, userOneId, auth.Token, "Initial", "https://imgur.com/old.png", "image", "Old Image");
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

                _client.DefaultRequestHeaders.Authorization = 
                    new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", auth.Token);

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
                _client.DefaultRequestHeaders.Authorization = null;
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
                var unique = Guid.NewGuid();
                var username1 = $"user1_{unique}";
                var username2 = $"user2_{unique}";
                
                userOneId = await CreateAccountAsync(username1);
                userTwoId = await CreateAccountAsync(username2);

                // Authenticate as user one
                var auth = await AuthenticateAsync(username1, "password");
                
                threadId = await CreateThreadAsync(userOneId, userTwoId, auth.Token);
                var message = await CreateMessageAsync(threadId, userOneId, auth.Token);
                messageId = message.Id;

                _client.DefaultRequestHeaders.Authorization = 
                    new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", auth.Token);

                var response = await _client.DeleteAsync($"api/directmessages/{messageId}");
                response.EnsureSuccessStatusCode();
                
                // Clear messageId so cleanup doesn't try to delete again
                messageId = 0;
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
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
    }
}
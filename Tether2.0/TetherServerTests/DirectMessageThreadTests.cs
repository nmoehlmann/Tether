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
    public class DirectMessageThreadsTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public DirectMessageThreadsTests(WebApplicationFactory<Tether2._0.Program> factory)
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

        private async Task<DirectMessageThread> CreateThreadAsync(int userOneId, int userTwoId, string token)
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
            return await response.Content.ReadFromJsonAsync<DirectMessageThread>();
        }

        [Fact]
        public async Task CreateThread_ValidData_ReturnsOk()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0;
            try
            {
                var unique = Guid.NewGuid();
                var username1 = $"user1_{unique}";
                var username2 = $"user2_{unique}";
                
                userOneId = await CreateAccountAsync(username1);
                userTwoId = await CreateAccountAsync(username2);

                // Authenticate as user one
                var auth = await AuthenticateAsync(username1, "password");
                
                var thread = await CreateThreadAsync(userOneId, userTwoId, auth.Token);
                thread.Should().NotBeNull();
                thread.UserOneId.Should().Be(userOneId);
                thread.UserTwoId.Should().Be(userTwoId);
                threadId = thread.Id;
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                if (threadId != 0)
                    await _client.DeleteAsync($"api/directmessagethreads/{threadId}");
                if (userOneId != 0)
                    await _client.DeleteAsync($"api/account/{userOneId}");
                if (userTwoId != 0)
                    await _client.DeleteAsync($"api/account/{userTwoId}");
            }
        }

        [Fact]
        public async Task GetThreadById_ValidId_ReturnsOk()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0;
            try
            {
                var unique = Guid.NewGuid();
                var username1 = $"user1_{unique}";
                var username2 = $"user2_{unique}";
                
                userOneId = await CreateAccountAsync(username1);
                userTwoId = await CreateAccountAsync(username2);

                // Authenticate as user one
                var auth = await AuthenticateAsync(username1, "password");
                
                var thread = await CreateThreadAsync(userOneId, userTwoId, auth.Token);
                threadId = thread.Id;

                _client.DefaultRequestHeaders.Authorization = 
                    new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", auth.Token);

                var response = await _client.GetAsync($"api/directmessagethreads/{threadId}");
                response.EnsureSuccessStatusCode();

                var fetched = await response.Content.ReadFromJsonAsync<DirectMessageThread>();
                fetched.Should().NotBeNull();
                fetched.Id.Should().Be(threadId);
                fetched.UserOneId.Should().Be(userOneId);
                fetched.UserTwoId.Should().Be(userTwoId);
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                if (threadId != 0)
                    await _client.DeleteAsync($"api/directmessagethreads/{threadId}");
                if (userOneId != 0)
                    await _client.DeleteAsync($"api/account/{userOneId}");
                if (userTwoId != 0)
                    await _client.DeleteAsync($"api/account/{userTwoId}");
            }
        }

        [Fact]
        public async Task GetThreadsForUser_ReturnsOk_WithOtherParticipant()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0;
            try
            {
                var unique = Guid.NewGuid();
                var username1 = $"user1_{unique}";
                var username2 = $"user2_{unique}";
                
                userOneId = await CreateAccountAsync(username1);
                userTwoId = await CreateAccountAsync(username2);

                // Authenticate as user one
                var auth = await AuthenticateAsync(username1, "password");
                
                var thread = await CreateThreadAsync(userOneId, userTwoId, auth.Token);
                threadId = thread.Id;

                _client.DefaultRequestHeaders.Authorization = 
                    new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", auth.Token);

                var response = await _client.GetAsync($"api/directmessagethreads/user/{userOneId}");
                response.EnsureSuccessStatusCode();

                var threads = await response.Content.ReadFromJsonAsync<IEnumerable<DirectMessageThreadWithParticipant>>();
                threads.Should().NotBeNull();
                
                var threadWithParticipant = threads.FirstOrDefault(t => t.Id == threadId);
                threadWithParticipant.Should().NotBeNull();
                threadWithParticipant.OtherParticipant.Should().NotBeNull();
                threadWithParticipant.OtherParticipant.Id.Should().Be(userTwoId);
                threadWithParticipant.OtherParticipant.Username.Should().Be(username2);
                threadWithParticipant.OtherParticipant.Password.Should().BeNull(); // Password should not be included
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                if (threadId != 0)
                    await _client.DeleteAsync($"api/directmessagethreads/{threadId}");
                if (userOneId != 0)
                    await _client.DeleteAsync($"api/account/{userOneId}");
                if (userTwoId != 0)
                    await _client.DeleteAsync($"api/account/{userTwoId}");
            }
        }

        [Fact]
        public async Task DeleteThread_ValidId_ReturnsOk()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0;
            try
            {
                var unique = Guid.NewGuid();
                var username1 = $"user1_{unique}";
                var username2 = $"user2_{unique}";
                
                userOneId = await CreateAccountAsync(username1);
                userTwoId = await CreateAccountAsync(username2);

                // Authenticate as user one
                var auth = await AuthenticateAsync(username1, "password");
                
                var thread = await CreateThreadAsync(userOneId, userTwoId, auth.Token);
                threadId = thread.Id;

                _client.DefaultRequestHeaders.Authorization = 
                    new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", auth.Token);

                var response = await _client.DeleteAsync($"api/directmessagethreads/{threadId}");
                response.EnsureSuccessStatusCode();
                
                // Clear threadId so cleanup doesn't try to delete again
                threadId = 0;
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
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
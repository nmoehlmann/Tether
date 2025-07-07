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
    public class DirectMessageThreadsTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public DirectMessageThreadsTests(WebApplicationFactory<Tether2._0.Program> factory)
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

        private async Task<DirectMessageThread> CreateThreadAsync(int userOneId, int userTwoId)
        {
            var thread = new DirectMessageThread
            {
                UserOneId = userOneId,
                UserTwoId = userTwoId
            };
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
                userOneId = await CreateAccountAsync();
                userTwoId = await CreateAccountAsync();

                var thread = await CreateThreadAsync(userOneId, userTwoId);
                thread.Should().NotBeNull();
                thread.UserOneId.Should().Be(userOneId);
                thread.UserTwoId.Should().Be(userTwoId);
                threadId = thread.Id;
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

        [Fact]
        public async Task GetThreadById_ValidId_ReturnsOk()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0;
            try
            {
                userOneId = await CreateAccountAsync();
                userTwoId = await CreateAccountAsync();
                var thread = await CreateThreadAsync(userOneId, userTwoId);
                threadId = thread.Id;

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
                if (threadId != 0)
                    await _client.DeleteAsync($"api/directmessagethreads/{threadId}");
                if (userOneId != 0)
                    await _client.DeleteAsync($"api/account/{userOneId}");
                if (userTwoId != 0)
                    await _client.DeleteAsync($"api/account/{userTwoId}");
            }
        }

        [Fact]
        public async Task GetThreadsForUser_ReturnsOk()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0;
            try
            {
                userOneId = await CreateAccountAsync();
                userTwoId = await CreateAccountAsync();
                var thread = await CreateThreadAsync(userOneId, userTwoId);
                threadId = thread.Id;

                var response = await _client.GetAsync($"api/directmessagethreads/user/{userOneId}");
                response.EnsureSuccessStatusCode();

                var threads = await response.Content.ReadFromJsonAsync<IEnumerable<DirectMessageThread>>();
                threads.Should().NotBeNull();
                threads.Should().Contain(t => t.Id == threadId);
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

        [Fact]
        public async Task DeleteThread_ValidId_ReturnsOk()
        {
            int userOneId = 0, userTwoId = 0, threadId = 0;
            try
            {
                userOneId = await CreateAccountAsync();
                userTwoId = await CreateAccountAsync();
                var thread = await CreateThreadAsync(userOneId, userTwoId);
                threadId = thread.Id;

                var response = await _client.DeleteAsync($"api/directmessagethreads/{threadId}");
                response.EnsureSuccessStatusCode();
            }
            finally
            {
                if (userOneId != 0)
                    await _client.DeleteAsync($"api/account/{userOneId}");
                if (userTwoId != 0)
                    await _client.DeleteAsync($"api/account/{userTwoId}");
            }
        }
    }
}
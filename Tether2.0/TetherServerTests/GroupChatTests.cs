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
    public class GroupChatTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public GroupChatTests(WebApplicationFactory<Tether2._0.Program> factory)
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

        private async Task<GroupChat> CreateGroupChatAsync(string name = null)
        {
            var chat = new GroupChat
            {
                Name = name ?? "Test GroupChat " + Guid.NewGuid()
            };
            var response = await _client.PostAsJsonAsync("api/groupchats", chat);
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadFromJsonAsync<GroupChat>();
        }

        [Fact]
        public async Task GetGroupChatsForUser_ValidUserId_ReturnsOk()
        {
            int userId = 0, chatId = 0, memberId = 0;
            try
            {
                // Create user
                var unique = Guid.NewGuid();
                var account = new Account
                {
                    Name = "Test User",
                    Username = $"user_{unique}",
                    Email = $"user_{unique}@test.com",
                    Birthday = "1990-01-01",
                    Password = "password"
                };
                var userResponse = await _client.PostAsJsonAsync("api/account", account);
                userResponse.EnsureSuccessStatusCode();
                var createdUser = await userResponse.Content.ReadFromJsonAsync<Account>();
                userId = createdUser.Id;

                // Create group chat
                var chat = new GroupChat
                {
                    Name = "Test GroupChat " + Guid.NewGuid()
                };
                var chatResponse = await _client.PostAsJsonAsync("api/groupchats", chat);
                chatResponse.EnsureSuccessStatusCode();
                var createdChat = await chatResponse.Content.ReadFromJsonAsync<GroupChat>();
                chatId = createdChat.Id;

                // Add user to group chat
                var member = new GroupChatMember
                {
                    User_id = userId,
                    Group_chat_id = chatId
                };
                var memberResponse = await _client.PostAsJsonAsync("api/groupchatmembers", member);
                memberResponse.EnsureSuccessStatusCode();
                var createdMember = await memberResponse.Content.ReadFromJsonAsync<GroupChatMember>();
                memberId = createdMember.Id;

                // Act: Get group chats for user
                var response = await _client.GetAsync($"api/groupchats/user/{userId}");
                response.EnsureSuccessStatusCode();

                var chats = await response.Content.ReadFromJsonAsync<IEnumerable<GroupChat>>();
                chats.Should().NotBeNull();
                chats.Should().Contain(c => c.Id == chatId);
            }
            finally
            {
                if (memberId != 0)
                    await _client.DeleteAsync($"api/groupchatmembers/{memberId}");
                if (chatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{chatId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task CreateGroupChat_ValidData_ReturnsOk()
        {
            int chatId = 0;
            try
            {
                var chat = await CreateGroupChatAsync("Integration GroupChat");
                chat.Should().NotBeNull();
                chat.Name.Should().Be("Integration GroupChat");
                chatId = chat.Id;
            }
            finally
            {
                if (chatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{chatId}");
            }
        }

        [Fact]
        public async Task GetGroupChatById_ValidId_ReturnsOk()
        {
            int chatId = 0;
            try
            {
                var chat = await CreateGroupChatAsync();
                chatId = chat.Id;

                var response = await _client.GetAsync($"api/groupchats/{chatId}");
                response.EnsureSuccessStatusCode();

                var fetched = await response.Content.ReadFromJsonAsync<GroupChat>();
                fetched.Should().NotBeNull();
                fetched.Id.Should().Be(chatId);
            }
            finally
            {
                if (chatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{chatId}");
            }
        }

        [Fact]
        public async Task UpdateGroupChat_ValidData_ReturnsOk()
        {
            int chatId = 0;
            try
            {
                var chat = await CreateGroupChatAsync();
                chatId = chat.Id;

                var update = new GroupChat
                {
                    Id = chatId,
                    Name = "Updated GroupChat"
                };
                var response = await _client.PutAsJsonAsync($"api/groupchats/{chatId}", update);
                response.EnsureSuccessStatusCode();

                var updated = await response.Content.ReadFromJsonAsync<GroupChat>();
                updated.Should().NotBeNull();
                updated.Name.Should().Be("Updated GroupChat");
            }
            finally
            {
                if (chatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{chatId}");
            }
        }

        [Fact]
        public async Task DeleteGroupChat_ValidId_ReturnsOk()
        {
            int chatId = 0;
            var chat = await CreateGroupChatAsync();
            chatId = chat.Id;

            var response = await _client.DeleteAsync($"api/groupchats/{chatId}");
            response.EnsureSuccessStatusCode();
        }
    }
}
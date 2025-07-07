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
    public class GroupChatMemberTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public GroupChatMemberTests(WebApplicationFactory<Tether2._0.Program> factory)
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

        private async Task<GroupChat> CreateGroupChatAsync()
        {
            var chat = new GroupChat
            {
                Name = "Test GroupChat " + Guid.NewGuid()
            };
            var response = await _client.PostAsJsonAsync("api/groupchats", chat);
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadFromJsonAsync<GroupChat>();
        }

        private async Task<GroupChatMember> AddMemberAsync(int userId, int groupChatId)
        {
            var member = new GroupChatMember
            {
                User_id = userId,
                Group_chat_id = groupChatId
            };
            var response = await _client.PostAsJsonAsync("api/groupchatmembers", member);
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadFromJsonAsync<GroupChatMember>();
        }

        [Fact]
        public async Task AddMember_ValidData_ReturnsOk()
        {
            int userId = 0, groupChatId = 0, memberId = 0;
            try
            {
                userId = await CreateAccountAsync();
                var chat = await CreateGroupChatAsync();
                groupChatId = chat.Id;

                var member = await AddMemberAsync(userId, groupChatId);
                member.Should().NotBeNull();
                member.User_id.Should().Be(userId);
                member.Group_chat_id.Should().Be(groupChatId);
                memberId = member.Id;
            }
            finally
            {
                if (memberId != 0)
                    await _client.DeleteAsync($"api/groupchatmembers/{memberId}");
                if (groupChatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{groupChatId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task GetMemberById_ValidId_ReturnsOk()
        {
            int userId = 0, groupChatId = 0, memberId = 0;
            try
            {
                userId = await CreateAccountAsync();
                var chat = await CreateGroupChatAsync();
                groupChatId = chat.Id;
                var member = await AddMemberAsync(userId, groupChatId);
                memberId = member.Id;

                var response = await _client.GetAsync($"api/groupchatmembers/{memberId}");
                response.EnsureSuccessStatusCode();

                var fetched = await response.Content.ReadFromJsonAsync<GroupChatMember>();
                fetched.Should().NotBeNull();
                fetched.Id.Should().Be(memberId);
            }
            finally
            {
                if (memberId != 0)
                    await _client.DeleteAsync($"api/groupchatmembers/{memberId}");
                if (groupChatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{groupChatId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task GetMembersForGroupChat_ReturnsOk()
        {
            int userId = 0, groupChatId = 0, memberId = 0;
            try
            {
                userId = await CreateAccountAsync();
                var chat = await CreateGroupChatAsync();
                groupChatId = chat.Id;
                var member = await AddMemberAsync(userId, groupChatId);
                memberId = member.Id;

                var response = await _client.GetAsync($"api/groupchatmembers/groupchat/{groupChatId}");
                response.EnsureSuccessStatusCode();

                var members = await response.Content.ReadFromJsonAsync<IEnumerable<GroupChatMember>>();
                members.Should().NotBeNull();
                members.Should().Contain(m => m.Id == memberId);
            }
            finally
            {
                if (memberId != 0)
                    await _client.DeleteAsync($"api/groupchatmembers/{memberId}");
                if (groupChatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{groupChatId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task GetMembershipsForUser_ReturnsOk()
        {
            int userId = 0, groupChatId = 0, memberId = 0;
            try
            {
                userId = await CreateAccountAsync();
                var chat = await CreateGroupChatAsync();
                groupChatId = chat.Id;
                var member = await AddMemberAsync(userId, groupChatId);
                memberId = member.Id;

                var response = await _client.GetAsync($"api/groupchatmembers/user/{userId}");
                response.EnsureSuccessStatusCode();

                var memberships = await response.Content.ReadFromJsonAsync<IEnumerable<GroupChatMember>>();
                memberships.Should().NotBeNull();
                memberships.Should().Contain(m => m.Id == memberId);
            }
            finally
            {
                if (memberId != 0)
                    await _client.DeleteAsync($"api/groupchatmembers/{memberId}");
                if (groupChatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{groupChatId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task RemoveMember_ValidId_ReturnsOk()
        {
            int userId = 0, groupChatId = 0, memberId = 0;
            try
            {
                userId = await CreateAccountAsync();
                var chat = await CreateGroupChatAsync();
                groupChatId = chat.Id;
                var member = await AddMemberAsync(userId, groupChatId);
                memberId = member.Id;

                var response = await _client.DeleteAsync($"api/groupchatmembers/{memberId}");
                response.EnsureSuccessStatusCode();
            }
            finally
            {
                if (groupChatId != 0)
                    await _client.DeleteAsync($"api/groupchats/{groupChatId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }
    }
}
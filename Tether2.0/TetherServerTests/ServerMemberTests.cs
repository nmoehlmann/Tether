using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using System.Net.Http.Json;
using Tether2._0.Models;
using Xunit;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace TetherServerTests
{
    public class ServerMemberTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public ServerMemberTests(WebApplicationFactory<Tether2._0.Program> factory)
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

        private async Task<int> CreateServerAsync()
        {
            var server = new Server { Name = "Test Server " + Guid.NewGuid(), InviteOnly = false };
            var response = await _client.PostAsJsonAsync("api/servers", server);
            response.EnsureSuccessStatusCode();
            var created = await response.Content.ReadFromJsonAsync<Server>();
            return created.Id;
        }

        private async Task<int> AddMemberAsync(int serverId, int userId)
        {
            var member = new ServerMember
            {
                ServerId = serverId,
                UserId = userId,
                IsAdmin = false,
                IsModerator = false
            };
            var response = await _client.PostAsJsonAsync("api/servermembers", member);
            response.EnsureSuccessStatusCode();
            var created = await response.Content.ReadFromJsonAsync<ServerMember>();
            return created.Id;
        }

        [Fact]
        public async Task AddMember_ValidData_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0;
            try
            {
                serverId = await CreateServerAsync();
                userId = await CreateAccountAsync();

                var member = new ServerMember
                {
                    ServerId = serverId,
                    UserId = userId,
                    IsAdmin = true,
                    IsModerator = false
                };
                var response = await _client.PostAsJsonAsync("api/servermembers", member);
                response.EnsureSuccessStatusCode();

                var created = await response.Content.ReadFromJsonAsync<ServerMember>();
                created.Should().NotBeNull();
                created.ServerId.Should().Be(serverId);
                created.UserId.Should().Be(userId);
                created.IsAdmin.Should().BeTrue();

                memberId = created.Id;
            }
            finally
            {
                if (memberId != 0)
                    await _client.DeleteAsync($"api/servermembers/{memberId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task GetMemberById_ValidId_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0;
            try
            {
                serverId = await CreateServerAsync();
                userId = await CreateAccountAsync();
                memberId = await AddMemberAsync(serverId, userId);

                var response = await _client.GetAsync($"api/servermembers/{memberId}");
                response.EnsureSuccessStatusCode();

                var member = await response.Content.ReadFromJsonAsync<ServerMember>();
                member.Should().NotBeNull();
                member.Id.Should().Be(memberId);
            }
            finally
            {
                if (memberId != 0)
                    await _client.DeleteAsync($"api/servermembers/{memberId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task GetMembersForServer_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0;
            try
            {
                serverId = await CreateServerAsync();
                userId = await CreateAccountAsync();
                memberId = await AddMemberAsync(serverId, userId);

                var response = await _client.GetAsync($"api/servermembers/server/{serverId}");
                response.EnsureSuccessStatusCode();

                var members = await response.Content.ReadFromJsonAsync<IEnumerable<ServerMember>>();
                members.Should().NotBeNull();
                members.Should().Contain(m => m.Id == memberId);
            }
            finally
            {
                if (memberId != 0)
                    await _client.DeleteAsync($"api/servermembers/{memberId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task GetMembershipsForAccount_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0;
            try
            {
                serverId = await CreateServerAsync();
                userId = await CreateAccountAsync();
                memberId = await AddMemberAsync(serverId, userId);

                var response = await _client.GetAsync($"api/servermembers/account/{userId}");
                response.EnsureSuccessStatusCode();

                var memberships = await response.Content.ReadFromJsonAsync<IEnumerable<ServerMember>>();
                memberships.Should().NotBeNull();
                memberships.Should().Contain(m => m.Id == memberId);
            }
            finally
            {
                if (memberId != 0)
                    await _client.DeleteAsync($"api/servermembers/{memberId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task UpdateMember_ValidData_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0;
            try
            {
                serverId = await CreateServerAsync();
                userId = await CreateAccountAsync();
                memberId = await AddMemberAsync(serverId, userId);

                var update = new ServerMember
                {
                    Id = memberId,
                    ServerId = serverId,
                    UserId = userId,
                    IsAdmin = true,
                    IsModerator = true
                };
                var response = await _client.PutAsJsonAsync($"api/servermembers/{memberId}", update);
                response.EnsureSuccessStatusCode();

                var updated = await response.Content.ReadFromJsonAsync<ServerMember>();
                updated.Should().NotBeNull();
                updated.IsAdmin.Should().BeTrue();
                updated.IsModerator.Should().BeTrue();
            }
            finally
            {
                if (memberId != 0)
                    await _client.DeleteAsync($"api/servermembers/{memberId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task RemoveMember_ValidId_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0;
            try
            {
                serverId = await CreateServerAsync();
                userId = await CreateAccountAsync();
                memberId = await AddMemberAsync(serverId, userId);

                var response = await _client.DeleteAsync($"api/servermembers/{memberId}");
                response.EnsureSuccessStatusCode();
            }
            finally
            {
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }
    }
}
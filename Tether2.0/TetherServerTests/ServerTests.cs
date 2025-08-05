using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using System.Net.Http.Json;
using Tether2._0.Models;
using Xunit;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Net.Http.Headers;

namespace TetherServerTests
{
    public class ServerTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public ServerTests(WebApplicationFactory<Tether2._0.Program> factory)
        {
            _client = factory.CreateClient();
        }

        private async Task<(int userId, string token)> CreateAuthenticatedUserAsync()
        {
            var unique = Guid.NewGuid();
            var username = $"user_{unique}";
            var password = "password";

            // Create account
            var account = new Account
            {
                Name = "Test User",
                Username = username,
                Email = $"user_{unique}@test.com",
                Birthday = "1990-01-01",
                Password = password
            };
            var accountResponse = await _client.PostAsJsonAsync("api/account", account);
            accountResponse.EnsureSuccessStatusCode();
            var createdAccount = await accountResponse.Content.ReadFromJsonAsync<Account>();

            // Authenticate
            var loginRequest = new Tether2._0.Models.LoginRequest 
            { 
                Username = username, 
                Password = password 
            };
            var authResponse = await _client.PostAsJsonAsync("api/account/authenticate", loginRequest);
            authResponse.EnsureSuccessStatusCode();
            var authResult = await authResponse.Content.ReadFromJsonAsync<AuthenticationResponse>();

            return (createdAccount.Id, authResult.Token);
        }

        private async Task<int> CreateServerAsync(string token, string name = null, bool inviteOnly = false)
        {
            _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
            
            var server = new Server
            {
                Name = name ?? "Test Server " + Guid.NewGuid(),
                InviteOnly = inviteOnly
            };
            var response = await _client.PostAsJsonAsync("api/servers", server);
            response.EnsureSuccessStatusCode();
            var created = await response.Content.ReadFromJsonAsync<Server>();
            return created.Id;
        }

        [Fact]
        public async Task CreateServer_ValidData_ReturnsOk()
        {
            int serverId = 0, userId = 0;
            try
            {
                var (userIdCreated, token) = await CreateAuthenticatedUserAsync();
                userId = userIdCreated;

                _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

                var server = new Server { Name = "Integration Server", InviteOnly = false };
                var response = await _client.PostAsJsonAsync("api/servers", server);
                response.EnsureSuccessStatusCode();

                var created = await response.Content.ReadFromJsonAsync<Server>();
                created.Should().NotBeNull();
                created.Name.Should().Be("Integration Server");
                created.InviteOnly.Should().BeFalse();

                serverId = created.Id;
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task GetServerById_ValidId_ReturnsOk()
        {
            int serverId = 0, userId = 0;
            try
            {
                var (userIdCreated, token) = await CreateAuthenticatedUserAsync();
                userId = userIdCreated;

                serverId = await CreateServerAsync(token);

                _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
                var response = await _client.GetAsync($"api/servers/{serverId}");
                response.EnsureSuccessStatusCode();

                var server = await response.Content.ReadFromJsonAsync<Server>();
                server.Should().NotBeNull();
                server.Id.Should().Be(serverId);
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task GetServersForUser_ValidUserId_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0;
            try
            {
                var (userIdCreated, token) = await CreateAuthenticatedUserAsync();
                userId = userIdCreated;

                _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

                // Create a server
                serverId = await CreateServerAsync(token);

                // Add the user to the server
                var serverMember = new ServerMember { ServerId = serverId, UserId = userId };
                var memberResponse = await _client.PostAsJsonAsync("api/servermembers", serverMember);
                memberResponse.EnsureSuccessStatusCode();
                var createdMember = await memberResponse.Content.ReadFromJsonAsync<ServerMember>();
                memberId = createdMember.Id;

                // Get servers for the user (user can only get their own servers)
                var response = await _client.GetAsync($"api/servers/user/{userId}");
                response.EnsureSuccessStatusCode();

                var servers = await response.Content.ReadFromJsonAsync<IEnumerable<Server>>();
                servers.Should().NotBeNull();
                servers.Should().Contain(s => s.Id == serverId);
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                if (memberId != 0)
                    await _client.DeleteAsync($"api/servermembers/{memberId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task GetAllServers_ReturnsOk()
        {
            int serverId = 0, userId = 0;
            try
            {
                var (userIdCreated, token) = await CreateAuthenticatedUserAsync();
                userId = userIdCreated;

                serverId = await CreateServerAsync(token);

                _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
                var response = await _client.GetAsync("api/servers");
                response.EnsureSuccessStatusCode();

                var servers = await response.Content.ReadFromJsonAsync<IEnumerable<Server>>();
                servers.Should().NotBeNull();
                servers.Should().Contain(s => s.Id == serverId);
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task UpdateServer_ValidData_ReturnsOk()
        {
            int serverId = 0, userId = 0;
            try
            {
                var (userIdCreated, token) = await CreateAuthenticatedUserAsync();
                userId = userIdCreated;

                serverId = await CreateServerAsync(token);

                _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
                var update = new Server { Id = serverId, Name = "Updated Server", InviteOnly = true };
                var response = await _client.PutAsJsonAsync($"api/servers/{serverId}", update);
                response.EnsureSuccessStatusCode();

                var updated = await response.Content.ReadFromJsonAsync<Server>();
                updated.Should().NotBeNull();
                updated.Name.Should().Be("Updated Server");
                updated.InviteOnly.Should().BeTrue();
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task DeleteServer_ValidId_ReturnsOk()
        {
            int userId = 0;
            try
            {
                var (userIdCreated, token) = await CreateAuthenticatedUserAsync();
                userId = userIdCreated;

                int serverId = await CreateServerAsync(token);

                _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
                var response = await _client.DeleteAsync($"api/servers/{serverId}");
                response.EnsureSuccessStatusCode();
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }

        [Fact]
        public async Task SearchServersByName_ValidQuery_ReturnsOk()
        {
            int serverId = 0, userId = 0;
            try
            {
                var (userIdCreated, token) = await CreateAuthenticatedUserAsync();
                userId = userIdCreated;

                var uniqueName = "SearchableServer" + Guid.NewGuid();
                serverId = await CreateServerAsync(token, uniqueName);

                _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
                var response = await _client.GetAsync($"api/servers/search/{uniqueName}");
                response.EnsureSuccessStatusCode();

                var servers = await response.Content.ReadFromJsonAsync<IEnumerable<Server>>();
                servers.Should().NotBeNull();
                servers.Should().Contain(s => s.Name == uniqueName);
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                if (userId != 0)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
        }
    }
}
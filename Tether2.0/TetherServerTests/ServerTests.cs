using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using System.Net.Http.Json;
using Tether2._0.Models;
using Xunit;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Npgsql;
using Microsoft.AspNetCore.Http.HttpResults;

namespace TetherServerTests
{
    public class ServerTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public ServerTests(WebApplicationFactory<Tether2._0.Program> factory)
        {
            _client = factory.CreateClient();
        }

        private async Task<int> CreateServerAsync(string name = null, bool inviteOnly = false)
        {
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
            int serverId = 0;
            try
            {
                var server = new Server { Name = "Integration Server", InviteOnly = false };
                var response = await _client.PostAsJsonAsync("api/servers", server);
                var content = await response.Content.ReadAsStringAsync();
                Console.WriteLine(content);
                response.EnsureSuccessStatusCode();

                var created = await response.Content.ReadFromJsonAsync<Server>();
                created.Should().NotBeNull();
                created.Name.Should().Be("Integration Server");
                created.InviteOnly.Should().BeFalse();

                serverId = created.Id;
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
            }
            finally
            {
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }

        [Fact]
        public async Task GetServerById_ValidId_ReturnsOk()
        {
            int serverId = 0;
            try
            {
                serverId = await CreateServerAsync();
                var response = await _client.GetAsync($"api/servers/{serverId}");
                response.EnsureSuccessStatusCode();

                var server = await response.Content.ReadFromJsonAsync<Server>();
                server.Should().NotBeNull();
                server.Id.Should().Be(serverId);
            }
            finally
            {
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }

        [Fact]
        public async Task GetServersForUser_ValidUserId_ReturnsOk()
        {
            int serverId = 0;
            int userId = 0;
            int memberId = 0;
            try
            {
                // 1. Create a user
                var user = new Account { Username = "testuser_" + Guid.NewGuid(), Password = "Test123!" };
                var userResponse = await _client.PostAsJsonAsync("api/account", user);
                userResponse.EnsureSuccessStatusCode();
                var createdUser = await userResponse.Content.ReadFromJsonAsync<Account>();
                userId = createdUser.Id;

                // 2. Create a server
                serverId = await CreateServerAsync();

                // 3. Add the user to the server
                var serverMember = new ServerMember { ServerId = serverId, UserId = userId };
                var memberResponse = await _client.PostAsJsonAsync("api/servermembers", serverMember);
                memberResponse.EnsureSuccessStatusCode();
                var createdMember = await memberResponse.Content.ReadFromJsonAsync<ServerMember>();
                memberId = createdMember.Id;

                // 4. Get servers for the user
                var response = await _client.GetAsync($"api/servers/user/{userId}");
                response.EnsureSuccessStatusCode();

                // 5. Assert the server is in the returned list
                var servers = await response.Content.ReadFromJsonAsync<IEnumerable<Server>>();
                servers.Should().NotBeNull();
                servers.Should().Contain(s => s.Id == serverId);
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
        public async Task GetAllServers_ReturnsOk()
        {
            int serverId = 0;
            try
            {
                serverId = await CreateServerAsync();
                var response = await _client.GetAsync("api/servers");
                response.EnsureSuccessStatusCode();

                var servers = await response.Content.ReadFromJsonAsync<IEnumerable<Server>>();
                servers.Should().NotBeNull();
                servers.Should().Contain(s => s.Id == serverId);
            }
            finally
            {
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }

        [Fact]
        public async Task UpdateServer_ValidData_ReturnsOk()
        {
            int serverId = 0;
            try
            {
                serverId = await CreateServerAsync();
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
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }

        [Fact]
        public async Task DeleteServer_ValidId_ReturnsOk()
        {
            int serverId = await CreateServerAsync();
            var response = await _client.DeleteAsync($"api/servers/{serverId}");
            response.EnsureSuccessStatusCode();
        }
    }
}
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
    public class ServerMemberTests : BaseTestClass
    {
        public ServerMemberTests(WebApplicationFactory<Tether2._0.Program> factory) : base(factory)
        {
        }

        [Fact]
        public async Task AddMember_ValidData_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0, serverOwnerId = 0;
            string token = null;
            try
            {
                // Create authenticated user to own the server
                var (serverOwnerIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                serverOwnerId = serverOwnerIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                userId = await CreateAccountAsync(); // Create another user to add as member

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
                await CleanupAsync(serverId, serverOwnerId, memberId: memberId, token: token);
                if (userId != 0 && userId != serverOwnerId)
                    await CleanupAsync(userId: userId);
            }
        }

        [Fact]
        public async Task GetMemberById_ValidId_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0, serverOwnerId = 0;
            string token = null;
            try
            {
                var (serverOwnerIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                serverOwnerId = serverOwnerIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                userId = await CreateAccountAsync();
                memberId = await AddServerMemberAsync(serverId, userId);

                var response = await _client.GetAsync($"api/servermembers/{memberId}");
                response.EnsureSuccessStatusCode();

                var member = await response.Content.ReadFromJsonAsync<ServerMember>();
                member.Should().NotBeNull();
                member.Id.Should().Be(memberId);
            }
            finally
            {
                await CleanupAsync(serverId, serverOwnerId, memberId: memberId, token: token);
                if (userId != 0 && userId != serverOwnerId)
                    await CleanupAsync(userId: userId);
            }
        }

        [Fact]
        public async Task GetMembersForServer_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0, serverOwnerId = 0;
            string token = null;
            try
            {
                var (serverOwnerIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                serverOwnerId = serverOwnerIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                userId = await CreateAccountAsync();
                memberId = await AddServerMemberAsync(serverId, userId);

                var response = await _client.GetAsync($"api/servermembers/server/{serverId}");
                response.EnsureSuccessStatusCode();

                var members = await response.Content.ReadFromJsonAsync<IEnumerable<ServerMember>>();
                members.Should().NotBeNull();
                members.Should().Contain(m => m.Id == memberId);
            }
            finally
            {
                await CleanupAsync(serverId, serverOwnerId, memberId: memberId, token: token);
                if (userId != 0 && userId != serverOwnerId)
                    await CleanupAsync(userId: userId);
            }
        }

        [Fact]
        public async Task GetMembershipsForAccount_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0, serverOwnerId = 0;
            string token = null;
            try
            {
                var (serverOwnerIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                serverOwnerId = serverOwnerIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                userId = await CreateAccountAsync();
                memberId = await AddServerMemberAsync(serverId, userId);

                var response = await _client.GetAsync($"api/servermembers/account/{userId}");
                response.EnsureSuccessStatusCode();

                var memberships = await response.Content.ReadFromJsonAsync<IEnumerable<ServerMember>>();
                memberships.Should().NotBeNull();
                memberships.Should().Contain(m => m.Id == memberId);
            }
            finally
            {
                await CleanupAsync(serverId, serverOwnerId, memberId: memberId, token: token);
                if (userId != 0 && userId != serverOwnerId)
                    await CleanupAsync(userId: userId);
            }
        }

        [Fact]
        public async Task UpdateMember_ValidData_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0, serverOwnerId = 0;
            string token = null;
            try
            {
                var (serverOwnerIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                serverOwnerId = serverOwnerIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                userId = await CreateAccountAsync();
                memberId = await AddServerMemberAsync(serverId, userId);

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
                await CleanupAsync(serverId, serverOwnerId, memberId: memberId, token: token);
                if (userId != 0 && userId != serverOwnerId)
                    await CleanupAsync(userId: userId);
            }
        }

        [Fact]
        public async Task RemoveMember_ValidId_ReturnsOk()
        {
            int serverId = 0, userId = 0, memberId = 0, serverOwnerId = 0;
            string token = null;
            try
            {
                var (serverOwnerIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                serverOwnerId = serverOwnerIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                userId = await CreateAccountAsync();
                memberId = await AddServerMemberAsync(serverId, userId);

                var response = await _client.DeleteAsync($"api/servermembers/{memberId}");
                response.EnsureSuccessStatusCode();
                
                // Member deleted successfully, don't try to delete it in cleanup
                memberId = 0;
            }
            finally
            {
                await CleanupAsync(serverId, serverOwnerId, memberId: memberId, token: token);
                if (userId != 0 && userId != serverOwnerId)
                    await CleanupAsync(userId: userId);
            }
        }
    }
}
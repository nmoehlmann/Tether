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
    public class ChannelTests : BaseTestClass
    {
        public ChannelTests(WebApplicationFactory<Tether2._0.Program> factory) : base(factory)
        {
        }

        [Fact]
        public async Task CreateChannel_ValidData_ReturnsOk()
        {
            int serverId = 0, channelId = 0, userId = 0;
            string token = null;
            try
            {
                // Create authenticated user and server
                var (userIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                userId = userIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                var channel = await CreateChannelAsync(serverId, "Integration Channel", false);
                
                channel.Should().NotBeNull();
                channel.Name.Should().Be("Integration Channel");
                channel.Server_id.Should().Be(serverId);
                channel.IsPrivate.Should().BeFalse();
                channelId = channel.Id;
            }
            finally
            {
                await CleanupAsync(serverId, userId, channelId, token: token);
            }
        }

        [Fact]
        public async Task GetChannelsForServer_ValidServerId_ReturnsOk()
        {
            int serverId = 0, channelId = 0, userId = 0;
            string token = null;
            try
            {
                var (userIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                userId = userIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                var channel = await CreateChannelAsync(serverId);
                channelId = channel.Id;

                var response = await _client.GetAsync($"api/channels/server/{serverId}");
                response.EnsureSuccessStatusCode();

                var channels = await response.Content.ReadFromJsonAsync<IEnumerable<Channel>>();
                channels.Should().NotBeNull();
                channels.Should().Contain(c => c.Id == channelId);
            }
            finally
            {
                await CleanupAsync(serverId, userId, channelId, token: token);
            }
        }

        [Fact]
        public async Task UpdateChannel_ValidData_ReturnsOk()
        {
            int serverId = 0, channelId = 0, userId = 0;
            string token = null;
            try
            {
                var (userIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                userId = userIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                var channel = await CreateChannelAsync(serverId);
                channelId = channel.Id;

                var update = new Channel
                {
                    Id = channelId,
                    Server_id = serverId,
                    Name = "Updated Channel",
                    IsPrivate = true
                };
                var response = await _client.PutAsJsonAsync($"api/channels/{channelId}", update);
                response.EnsureSuccessStatusCode();

                var updated = await response.Content.ReadFromJsonAsync<Channel>();
                updated.Should().NotBeNull();
                updated.Name.Should().Be("Updated Channel");
                updated.IsPrivate.Should().BeTrue();
            }
            finally
            {
                await CleanupAsync(serverId, userId, channelId, token: token);
            }
        }

        [Fact]
        public async Task DeleteChannel_ValidId_ReturnsOk()
        {
            int serverId = 0, channelId = 0, userId = 0;
            string token = null;
            try
            {
                var (userIdCreated, tokenCreated) = await CreateAuthenticatedUserAsync();
                userId = userIdCreated;
                token = tokenCreated;
                
                serverId = await CreateServerAsync(token);
                var channel = await CreateChannelAsync(serverId);
                channelId = channel.Id;

                var response = await _client.DeleteAsync($"api/channels/{channelId}");
                response.EnsureSuccessStatusCode();
                
                // Channel deleted successfully, don't try to delete it in cleanup
                channelId = 0;
            }
            finally
            {
                await CleanupAsync(serverId, userId, channelId, token: token);
            }
        }
    }
}
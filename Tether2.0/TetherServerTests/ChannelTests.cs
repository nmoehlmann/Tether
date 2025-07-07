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
    public class ChannelTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public ChannelTests(WebApplicationFactory<Tether2._0.Program> factory)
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
            var res = await _client.PostAsJsonAsync("api/servers", server);
            res.EnsureSuccessStatusCode();
            var createdServer = await res.Content.ReadFromJsonAsync<Server>();
            return createdServer.Id;
        }

        private async Task<Channel> CreateChannelAsync(int serverId, string name = null, bool isPrivate = false)
        {
            var channel = new Channel
            {
                Server_id = serverId,
                Name = name ?? "Test Channel " + Guid.NewGuid(),
                IsPrivate = isPrivate
            };
            var res = await _client.PostAsJsonAsync("api/channels", channel);
            res.EnsureSuccessStatusCode();
            return await res.Content.ReadFromJsonAsync<Channel>();
        }

        [Fact]
        public async Task CreateChannel_ValidData_ReturnsOk()
        {
            int serverId = 0, channelId = 0;
            try
            {
                serverId = await CreateServerAsync();
                var channel = await CreateChannelAsync(serverId, "Integration Channel", false);
                channel.Should().NotBeNull();
                channel.Name.Should().Be("Integration Channel");
                channel.Server_id.Should().Be(serverId);
                channel.IsPrivate.Should().BeFalse();
                channelId = channel.Id;
            }
            finally
            {
                if (channelId != 0)
                    await _client.DeleteAsync($"api/channels/{channelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }

        [Fact]
        public async Task GetChannelsForServer_ValidServerId_ReturnsOk()
        {
            int serverId = 0, channelId = 0;
            try
            {
                serverId = await CreateServerAsync();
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
                if (channelId != 0)
                    await _client.DeleteAsync($"api/channels/{channelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }

        [Fact]
        public async Task UpdateChannel_ValidData_ReturnsOk()
        {
            int serverId = 0, channelId = 0;
            try
            {
                serverId = await CreateServerAsync();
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
                if (channelId != 0)
                    await _client.DeleteAsync($"api/channels/{channelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }

        [Fact]
        public async Task DeleteChannel_ValidId_ReturnsOk()
        {
            int serverId = 0, channelId = 0;
            try
            {
                serverId = await CreateServerAsync();
                var channel = await CreateChannelAsync(serverId);
                channelId = channel.Id;

                var response = await _client.DeleteAsync($"api/channels/{channelId}");
                response.EnsureSuccessStatusCode();
            }
            finally
            {
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }
    }
}
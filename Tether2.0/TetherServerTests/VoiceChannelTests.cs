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
    public class VoiceChannelTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public VoiceChannelTests(WebApplicationFactory<Tether2._0.Program> factory)
        {
            _client = factory.CreateClient();
        }

        private async Task<int> CreateServerAsync()
        {
            var server = new Server
            {
                Name = "Test Server " + Guid.NewGuid(),
                InviteOnly = false
            };
            var res = await _client.PostAsJsonAsync("api/servers", server);
            res.EnsureSuccessStatusCode();
            var created = await res.Content.ReadFromJsonAsync<Server>();
            return created.Id;
        }

        private async Task<Channel> CreateVoiceChannelAsync(int serverId, string name = null)
        {
            var channel = new Channel
            {
                Server_id = serverId,
                Name = name ?? "Voice Channel " + Guid.NewGuid(),
                IsPrivate = false,
                Type = "voice"
            };
            var res = await _client.PostAsJsonAsync("api/voicechannels", channel);
            res.EnsureSuccessStatusCode();
            return await res.Content.ReadFromJsonAsync<Channel>();
        }

        [Fact]
        public async Task CreateVoiceChannel_ValidData_ReturnsOk()
        {
            int serverId = 0, channelId = 0;
            try
            {
                serverId = await CreateServerAsync();
                var channel = await CreateVoiceChannelAsync(serverId, "General Voice");
                
                channel.Should().NotBeNull();
                channel.Name.Should().Be("General Voice");
                channel.Server_id.Should().Be(serverId);
                channel.Type.Should().Be("voice");
                channel.IsPrivate.Should().BeFalse();
                channelId = channel.Id;
            }
            finally
            {
                if (channelId != 0)
                    await _client.DeleteAsync($"api/voicechannels/{channelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }

        [Fact]
        public async Task GetVoiceChannelsForServer_ReturnsOnlyVoiceChannels()
        {
            int serverId = 0, voiceChannelId = 0, textChannelId = 0;
            try
            {
                serverId = await CreateServerAsync();
                
                // Create a voice channel
                var voiceChannel = await CreateVoiceChannelAsync(serverId);
                voiceChannelId = voiceChannel.Id;

                // Create a text channel
                var textChannel = new Channel
                {
                    Server_id = serverId,
                    Name = "Text Channel " + Guid.NewGuid(),
                    IsPrivate = false,
                    Type = "text"
                };
                var textRes = await _client.PostAsJsonAsync("api/channels", textChannel);
                textRes.EnsureSuccessStatusCode();
                var createdTextChannel = await textRes.Content.ReadFromJsonAsync<Channel>();
                textChannelId = createdTextChannel.Id;

                // Get voice channels for server
                var response = await _client.GetAsync($"api/voicechannels/server/{serverId}");
                response.EnsureSuccessStatusCode();

                var voiceChannels = await response.Content.ReadFromJsonAsync<IEnumerable<Channel>>();
                voiceChannels.Should().NotBeNull();
                voiceChannels.Should().Contain(c => c.Id == voiceChannelId && c.Type == "voice");
                voiceChannels.Should().NotContain(c => c.Id == textChannelId);
                voiceChannels.All(c => c.Type == "voice").Should().BeTrue();
            }
            finally
            {
                if (voiceChannelId != 0)
                    await _client.DeleteAsync($"api/voicechannels/{voiceChannelId}");
                if (textChannelId != 0)
                    await _client.DeleteAsync($"api/channels/{textChannelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }

        [Fact]
        public async Task GetVoiceChannelById_ValidId_ReturnsVoiceChannel()
        {
            int serverId = 0, channelId = 0;
            try
            {
                serverId = await CreateServerAsync();
                var channel = await CreateVoiceChannelAsync(serverId);
                channelId = channel.Id;

                var response = await _client.GetAsync($"api/voicechannels/{channelId}");
                response.EnsureSuccessStatusCode();

                var fetched = await response.Content.ReadFromJsonAsync<Channel>();
                fetched.Should().NotBeNull();
                fetched.Id.Should().Be(channelId);
                fetched.Type.Should().Be("voice");
            }
            finally
            {
                if (channelId != 0)
                    await _client.DeleteAsync($"api/voicechannels/{channelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }

        [Fact]
        public async Task UpdateVoiceChannel_ValidData_ReturnsUpdatedChannel()
        {
            int serverId = 0, channelId = 0;
            try
            {
                serverId = await CreateServerAsync();
                var channel = await CreateVoiceChannelAsync(serverId);
                channelId = channel.Id;

                var update = new Channel
                {
                    Id = channelId,
                    Server_id = serverId,
                    Name = "Updated Voice Channel",
                    IsPrivate = true,
                    Type = "voice"
                };

                var response = await _client.PutAsJsonAsync($"api/voicechannels/{channelId}", update);
                response.EnsureSuccessStatusCode();

                var updated = await response.Content.ReadFromJsonAsync<Channel>();
                updated.Should().NotBeNull();
                updated.Name.Should().Be("Updated Voice Channel");
                updated.IsPrivate.Should().BeTrue();
                updated.Type.Should().Be("voice");
            }
            finally
            {
                if (channelId != 0)
                    await _client.DeleteAsync($"api/voicechannels/{channelId}");
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }

        [Fact]
        public async Task DeleteVoiceChannel_ValidId_ReturnsOk()
        {
            int serverId = 0, channelId = 0;
            try
            {
                serverId = await CreateServerAsync();
                var channel = await CreateVoiceChannelAsync(serverId);
                channelId = channel.Id;

                var response = await _client.DeleteAsync($"api/voicechannels/{channelId}");
                response.EnsureSuccessStatusCode();

                // Verify the channel is deleted
                var getResponse = await _client.GetAsync($"api/voicechannels/{channelId}");
                getResponse.StatusCode.Should().Be(System.Net.HttpStatusCode.NotFound);
            }
            finally
            {
                if (serverId != 0)
                    await _client.DeleteAsync($"api/servers/{serverId}");
            }
        }
    }
}
using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using System.Net.Http.Json;
using Tether2._0.Models;
using Xunit;
using System;
using System.Collections.Generic;
using System.Net.Http.Headers;
using System.Threading.Tasks;

namespace TetherServerTests
{
    public abstract class BaseTestClass : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        protected readonly HttpClient _client;

        protected BaseTestClass(WebApplicationFactory<Tether2._0.Program> factory)
        {
            _client = factory.CreateClient();
        }

        protected async Task<int> CreateAccountAsync(string username = null, string password = "password")
        {
            var unique = Guid.NewGuid();
            var accountData = new Account
            {
                Name = "Test User",
                Username = username ?? $"user_{unique}",
                Email = $"user_{unique}@test.com",
                Birthday = "1990-01-01",
                Password = password
            };
            var response = await _client.PostAsJsonAsync("api/account", accountData);
            response.EnsureSuccessStatusCode();
            var created = await response.Content.ReadFromJsonAsync<Account>();
            return created.Id;
        }

        protected async Task<string> AuthenticateAsync(string username, string password)
        {
            var loginRequest = new Tether2._0.Models.LoginRequest 
            { 
                Username = username, 
                Password = password 
            };
            
            var response = await _client.PostAsJsonAsync("api/account/authenticate", loginRequest);
            response.EnsureSuccessStatusCode();
            
            var authResponse = await response.Content.ReadFromJsonAsync<AuthenticationResponse>();
            return authResponse.Token;
        }

        protected async Task<(int userId, string token)> CreateAuthenticatedUserAsync(string username = null, string password = "password")
        {
            var actualUsername = username ?? $"user_{Guid.NewGuid()}";
            var userId = await CreateAccountAsync(actualUsername, password);
            var token = await AuthenticateAsync(actualUsername, password);
            return (userId, token);
        }

        protected async Task<int> CreateServerAsync(string token, string name = null, bool inviteOnly = false)
        {
            // Set authorization header
            _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
            
            var server = new Server
            {
                Name = name ?? "Test Server " + Guid.NewGuid(),
                InviteOnly = inviteOnly
            };
            var response = await _client.PostAsJsonAsync("api/servers", server);
            response.EnsureSuccessStatusCode();
            var created = await response.Content.ReadFromJsonAsync<Server>();
            
            // Clear authorization header to avoid affecting other tests
            _client.DefaultRequestHeaders.Authorization = null;
            
            return created.Id;
        }

        protected async Task<Channel> CreateChannelAsync(int serverId, string name = null, bool isPrivate = false)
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

        protected async Task<int> AddServerMemberAsync(int serverId, int userId)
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

        protected async Task CleanupAsync(int? serverId = null, int? userId = null, int? channelId = null, int? memberId = null, string token = null)
        {
            try
            {
                // Set auth header if token provided
                if (!string.IsNullOrEmpty(token))
                {
                    _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
                }

                // Clean up in dependency order
                if (memberId.HasValue)
                    await _client.DeleteAsync($"api/servermembers/{memberId}");
                
                if (channelId.HasValue)
                    await _client.DeleteAsync($"api/channels/{channelId}");
                
                if (serverId.HasValue)
                    await _client.DeleteAsync($"api/servers/{serverId}");
                
                if (userId.HasValue)
                    await _client.DeleteAsync($"api/account/{userId}");
            }
            catch (Exception ex)
            {
                // Log cleanup failures but don't fail the test
                Console.WriteLine($"[CLEANUP WARNING] Failed to cleanup resources: {ex.Message}");
            }
            finally
            {
                // Always clear auth header
                _client.DefaultRequestHeaders.Authorization = null;
            }
        }
    }
}
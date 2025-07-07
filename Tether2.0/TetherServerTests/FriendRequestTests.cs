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
    public class FriendRequestTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public FriendRequestTests(WebApplicationFactory<Tether2._0.Program> factory)
        {
            _client = factory.CreateClient();
        }

        private async Task<(int, int)> CreateTwoAccountsAsync()
        {
            var account1 = new Account
            {
                Name = "User One",
                Username = "userone_" + Guid.NewGuid(),
                Email = "userone_" + Guid.NewGuid() + "@example.com",
                Birthday = "1990-01-01",
                Password = "password"
            };
            var account2 = new Account
            {
                Name = "User Two",
                Username = "usertwo_" + Guid.NewGuid(),
                Email = "usertwo_" + Guid.NewGuid() + "@example.com",
                Birthday = "1991-01-01",
                Password = "password"
            };

            var resp1 = await _client.PostAsJsonAsync("api/account", account1);
            resp1.EnsureSuccessStatusCode();
            var created1 = await resp1.Content.ReadFromJsonAsync<Account>();

            var resp2 = await _client.PostAsJsonAsync("api/account", account2);
            resp2.EnsureSuccessStatusCode();
            var created2 = await resp2.Content.ReadFromJsonAsync<Account>();

            return (created1.Id, created2.Id);
        }

        [Fact]
        public async Task CreateFriendRequest_ValidData_ReturnsOk()
        {
            int id1 = 0, id2 = 0, requestId = 0;
            try
            {
                (id1, id2) = await CreateTwoAccountsAsync();

                var request = new FriendRequest
                {
                    Sender_id = id1,
                    Receiver_id = id2
                };

                var response = await _client.PostAsJsonAsync("api/friendrequest", request);
                response.EnsureSuccessStatusCode();

                var created = await response.Content.ReadFromJsonAsync<FriendRequest>();
                created.Should().NotBeNull();
                created.Sender_id.Should().Be(id1);
                created.Receiver_id.Should().Be(id2);

                requestId = created.Id;
            }
            finally
            {
                if (requestId != 0)
                    await _client.DeleteAsync($"api/friendrequest/{requestId}");
                if (id1 != 0)
                    await _client.DeleteAsync($"api/account/{id1}");
                if (id2 != 0)
                    await _client.DeleteAsync($"api/account/{id2}");
            }
        }

        [Fact]
        public async Task GetFriendRequestById_ValidId_ReturnsOk()
        {
            int id1 = 0, id2 = 0, requestId = 0;
            try
            {
                (id1, id2) = await CreateTwoAccountsAsync();

                var request = new FriendRequest { Sender_id = id1, Receiver_id = id2 };
                var createResponse = await _client.PostAsJsonAsync("api/friendrequest", request);
                createResponse.EnsureSuccessStatusCode();
                var created = await createResponse.Content.ReadFromJsonAsync<FriendRequest>();
                requestId = created.Id;

                var response = await _client.GetAsync($"api/friendrequest/{requestId}");
                response.EnsureSuccessStatusCode();

                var fetched = await response.Content.ReadFromJsonAsync<FriendRequest>();
                fetched.Should().NotBeNull();
                fetched.Id.Should().Be(requestId);
            }
            finally
            {
                if (requestId != 0)
                    await _client.DeleteAsync($"api/friendrequest/{requestId}");
                if (id1 != 0)
                    await _client.DeleteAsync($"api/account/{id1}");
                if (id2 != 0)
                    await _client.DeleteAsync($"api/account/{id2}");
            }
        }

        [Fact]
        public async Task GetFriendRequestsForUser_ReturnsOk()
        {
            int id1 = 0, id2 = 0, requestId = 0;
            try
            {
                (id1, id2) = await CreateTwoAccountsAsync();

                var request = new FriendRequest { Sender_id = id1, Receiver_id = id2 };
                var createResponse = await _client.PostAsJsonAsync("api/friendrequest", request);
                createResponse.EnsureSuccessStatusCode();
                var created = await createResponse.Content.ReadFromJsonAsync<FriendRequest>();
                requestId = created.Id;

                var response = await _client.GetAsync($"api/friendrequest/user/{id1}");
                response.EnsureSuccessStatusCode();

                var result = await response.Content.ReadFromJsonAsync<FriendRequestsForUserResult>();
                result.Should().NotBeNull();
                result.Sent.Should().Contain(r => r.Id == requestId && r.Sender_id == id1 && r.Receiver_id == id2);
                result.Received.Should().NotContain(r => r.Id == requestId); // id1 is the sender, not the receiver
            }
            finally
            {
                if (requestId != 0)
                    await _client.DeleteAsync($"api/friendrequest/{requestId}");
                if (id1 != 0)
                    await _client.DeleteAsync($"api/account/{id1}");
                if (id2 != 0)
                    await _client.DeleteAsync($"api/account/{id2}");
            }
        }

        [Fact]
        public async Task DeleteFriendRequest_ValidId_ReturnsOk()
        {
            int id1 = 0, id2 = 0, requestId = 0;
            try
            {
                (id1, id2) = await CreateTwoAccountsAsync();

                var request = new FriendRequest { Sender_id = id1, Receiver_id = id2 };
                var createResponse = await _client.PostAsJsonAsync("api/friendrequest", request);
                createResponse.EnsureSuccessStatusCode();
                var created = await createResponse.Content.ReadFromJsonAsync<FriendRequest>();
                requestId = created.Id;

                var deleteResponse = await _client.DeleteAsync($"api/friendrequest/{requestId}");
                deleteResponse.EnsureSuccessStatusCode();
            }
            finally
            {
                if (id1 != 0)
                    await _client.DeleteAsync($"api/account/{id1}");
                if (id2 != 0)
                    await _client.DeleteAsync($"api/account/{id2}");
            }
        }
    }
}
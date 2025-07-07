using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using System.Net.Http.Json;
using Tether2._0.Models;
using Xunit;
using System.Collections.Generic;
using System;
using System.Threading.Tasks;

namespace TetherServerTests
{
    public class FriendshipTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public FriendshipTests(WebApplicationFactory<Tether2._0.Program> factory)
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
        public async Task CreateFriendship_ValidData_ReturnsCreated()
        {
            int id1 = 0, id2 = 0, friendshipId = 0;
            try
            {
                (id1, id2) = await CreateTwoAccountsAsync();

                var friendship = new Friendship
                {
                    User_one_id = id1,
                    User_two_id = id2
                };

                var response = await _client.PostAsJsonAsync("api/friendships", friendship);
                response.EnsureSuccessStatusCode();
                response.StatusCode.Should().Be(System.Net.HttpStatusCode.Created);

                var created = await response.Content.ReadFromJsonAsync<Friendship>();
                created.Should().NotBeNull();
                created.User_one_id.Should().Be(id1);
                created.User_two_id.Should().Be(id2);

                friendshipId = created.Id;
            }
            finally
            {
                if (friendshipId != 0)
                    await _client.DeleteAsync($"api/friendships/{friendshipId}");
                if (id1 != 0)
                    await _client.DeleteAsync($"api/account/{id1}");
                if (id2 != 0)
                    await _client.DeleteAsync($"api/account/{id2}");
            }
        }

        [Fact]
        public async Task GetAllFriendships_ReturnsOk()
        {
            int id1 = 0, id2 = 0, friendshipId = 0;
            try
            {
                (id1, id2) = await CreateTwoAccountsAsync();

                var friendship = new Friendship { User_one_id = id1, User_two_id = id2 };
                var createResponse = await _client.PostAsJsonAsync("api/friendships", friendship);
                createResponse.EnsureSuccessStatusCode();
                var created = await createResponse.Content.ReadFromJsonAsync<Friendship>();
                friendshipId = created.Id;

                var response = await _client.GetAsync("api/friendships");
                response.EnsureSuccessStatusCode();

                var friendships = await response.Content.ReadFromJsonAsync<IEnumerable<Friendship>>();
                friendships.Should().NotBeNull();
            }
            finally
            {
                if (friendshipId != 0)
                    await _client.DeleteAsync($"api/friendships/{friendshipId}");
                if (id1 != 0)
                    await _client.DeleteAsync($"api/account/{id1}");
                if (id2 != 0)
                    await _client.DeleteAsync($"api/account/{id2}");
            }
        }

        [Fact]
        public async Task GetFriendshipById_ValidId_ReturnsOk()
        {
            int id1 = 0, id2 = 0, friendshipId = 0;
            try
            {
                (id1, id2) = await CreateTwoAccountsAsync();

                var friendship = new Friendship { User_one_id = id1, User_two_id = id2 };
                var createResponse = await _client.PostAsJsonAsync("api/friendships", friendship);
                createResponse.EnsureSuccessStatusCode();
                var created = await createResponse.Content.ReadFromJsonAsync<Friendship>();
                friendshipId = created.Id;

                var response = await _client.GetAsync($"api/friendships/{created.Id}");
                response.EnsureSuccessStatusCode();

                var fetched = await response.Content.ReadFromJsonAsync<Friendship>();
                fetched.Should().NotBeNull();
                fetched.Id.Should().Be(created.Id);
            }
            finally
            {
                if (friendshipId != 0)
                    await _client.DeleteAsync($"api/friendships/{friendshipId}");
                if (id1 != 0)
                    await _client.DeleteAsync($"api/account/{id1}");
                if (id2 != 0)
                    await _client.DeleteAsync($"api/account/{id2}");
            }
        }

        [Fact]
        public async Task GetFriendshipsForUser_ReturnsOk()
        {
            int id1 = 0, id2 = 0, friendshipId = 0;
            try
            {
                (id1, id2) = await CreateTwoAccountsAsync();

                var friendship = new Friendship { User_one_id = id1, User_two_id = id2 };
                var createResponse = await _client.PostAsJsonAsync("api/friendships", friendship);
                createResponse.EnsureSuccessStatusCode();
                var created = await createResponse.Content.ReadFromJsonAsync<Friendship>();
                friendshipId = created.Id;

                var response = await _client.GetAsync($"api/friendships/user/{id1}");
                response.EnsureSuccessStatusCode();

                var friendships = await response.Content.ReadFromJsonAsync<IEnumerable<Friendship>>();
                friendships.Should().NotBeNull();
                friendships.Should().Contain(f => f.User_one_id == id1 || f.User_two_id == id1);
            }
            finally
            {
                if (friendshipId != 0)
                    await _client.DeleteAsync($"api/friendships/{friendshipId}");
                if (id1 != 0)
                    await _client.DeleteAsync($"api/account/{id1}");
                if (id2 != 0)
                    await _client.DeleteAsync($"api/account/{id2}");
            }
        }

        [Fact]
        public async Task UpdateFriendship_ValidData_ReturnsOk()
        {
            int id1 = 0, id2 = 0, id3 = 0, friendshipId = 0;
            try
            {
                (id1, id2) = await CreateTwoAccountsAsync();
                (_, id3) = await CreateTwoAccountsAsync(); // create a third account for update

                var friendship = new Friendship { User_one_id = id1, User_two_id = id2 };
                var createResponse = await _client.PostAsJsonAsync("api/friendships", friendship);
                createResponse.EnsureSuccessStatusCode();
                var created = await createResponse.Content.ReadFromJsonAsync<Friendship>();
                friendshipId = created.Id;

                // Update it to use id3 as the second user
                var updated = new Friendship { Id = created.Id, User_one_id = id1, User_two_id = id3 };
                var updateResponse = await _client.PutAsJsonAsync($"api/friendships/{created.Id}", updated);
                updateResponse.EnsureSuccessStatusCode();

                var updatedFriendship = await updateResponse.Content.ReadFromJsonAsync<Friendship>();
                updatedFriendship.Should().NotBeNull();
                updatedFriendship.User_two_id.Should().Be(id3);
            }
            finally
            {
                if (friendshipId != 0)
                    await _client.DeleteAsync($"api/friendships/{friendshipId}");
                if (id1 != 0)
                    await _client.DeleteAsync($"api/account/{id1}");
                if (id2 != 0)
                    await _client.DeleteAsync($"api/account/{id2}");
                if (id3 != 0)
                    await _client.DeleteAsync($"api/account/{id3}");
            }
        }

        // For DeleteFriendship_ValidId_ReturnsNoContent, the friendship is already deleted in the test, so just clean up accounts.
        [Fact]
        public async Task DeleteFriendship_ValidId_ReturnsNoContent()
        {
            int id1 = 0, id2 = 0;
            try
            {
                (id1, id2) = await CreateTwoAccountsAsync();

                var friendship = new Friendship { User_one_id = id1, User_two_id = id2 };
                var createResponse = await _client.PostAsJsonAsync("api/friendships", friendship);
                createResponse.EnsureSuccessStatusCode();
                var created = await createResponse.Content.ReadFromJsonAsync<Friendship>();

                var deleteResponse = await _client.DeleteAsync($"api/friendships/{created.Id}");
                deleteResponse.StatusCode.Should().Be(System.Net.HttpStatusCode.NoContent);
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
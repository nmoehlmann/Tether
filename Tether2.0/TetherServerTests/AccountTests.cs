using FluentAssertions;
using Microsoft.AspNetCore.Identity.Data;
using Microsoft.AspNetCore.Mvc.Testing;
using System.Net.Http.Json;
using Tether2._0.Models;
using Xunit;
using System;

namespace TetherServerTests
{
    public class AccountTests : IClassFixture<WebApplicationFactory<Tether2._0.Program>>
    {
        private readonly HttpClient _client;

        public AccountTests(WebApplicationFactory<Tether2._0.Program> factory)
        {
            _client = factory.CreateClient();
        }

        private async Task<int> CreateAccountAsync(string username = null, string password = "password")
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

        [Fact]
        public async Task GetAccountById_ValidId_ReturnsOk()
        {
            int createdId = 0;
            try
            {
                createdId = await CreateAccountAsync();
                var response = await _client.GetAsync($"api/account/{createdId}");
                response.EnsureSuccessStatusCode();
            }
            finally
            {
                if (createdId != 0)
                    await _client.DeleteAsync($"api/account/{createdId}");
            }
        }

        [Fact]
        public async Task AuthenticateAccount_ValidCredentials_ReturnsOk()
        {
            int createdId = 0;
            var username = $"cook_{Guid.NewGuid()}";
            var password = "password";
            try
            {
                createdId = await CreateAccountAsync(username, password);

                var loginRequest = new Tether2._0.Models.LoginRequest { Username = username, Password = password };
                var response = await _client.PostAsJsonAsync("api/account/authenticate", loginRequest);

                response.EnsureSuccessStatusCode();
                var account = await response.Content.ReadFromJsonAsync<Account>();
                account.Should().NotBeNull();
                account.Username.Should().Be(username);
            }
            finally
            {
                if (createdId != 0)
                    await _client.DeleteAsync($"api/account/{createdId}");
            }
        }

        [Fact]
        public async Task CreateAccount_ValidData_ReturnsOk()
        {
            int createdId = 0;
            try
            {
                var unique = Guid.NewGuid();
                var accountData = new Account
                {
                    Name = "Nathan Moehlmann",
                    Username = $"grumpycookie_{unique}",
                    Email = $"nm_{unique}@gmail.com",
                    Birthday = "1990-3-2",
                    Password = "password"
                };

                var response = await _client.PostAsJsonAsync("api/account", accountData);
                response.EnsureSuccessStatusCode();

                var created = await response.Content.ReadFromJsonAsync<Account>();
                createdId = created.Id;
            }
            finally
            {
                if (createdId != 0)
                    await _client.DeleteAsync($"api/account/{createdId}");
            }
        }

        [Fact]
        public async Task DeleteAccount_ValidId_ReturnsOk()
        {
            int createdId = 0;
            try
            {
                createdId = await CreateAccountAsync();
                var response = await _client.DeleteAsync($"api/account/{createdId}");
                response.EnsureSuccessStatusCode();
                // No further cleanup needed, account is deleted
                createdId = 0;
            }
            finally
            {
                if (createdId != 0)
                    await _client.DeleteAsync($"api/account/{createdId}");
            }
        }

        [Fact]
        public async Task UpdateAccount_ValidData_ReturnsOk()
        {
            int createdId = 0;
            try
            {
                var unique = Guid.NewGuid();
                var username = $"updateuser_{unique}";
                createdId = await CreateAccountAsync(username);

                var updateData = new Account
                {
                    Id = createdId,
                    Name = "Updated Name",
                    Username = username,
                    Email = $"updated_{unique}@email.com",
                    Birthday = "1991-02-02",
                    Password = "newpassword"
                };

                var updateResponse = await _client.PutAsJsonAsync($"api/account/{createdId}", updateData);

                updateResponse.EnsureSuccessStatusCode();
                var updatedAccount = await updateResponse.Content.ReadFromJsonAsync<Account>();
                updatedAccount.Should().NotBeNull();
                updatedAccount.Name.Should().Be("Updated Name");
                updatedAccount.Email.Should().Be($"updated_{unique}@email.com");
                updatedAccount.Birthday.Should().Be("1991-02-02");
                updatedAccount.Password.Should().Be("newpassword");
            }
            finally
            {
                if (createdId != 0)
                    await _client.DeleteAsync($"api/account/{createdId}");
            }
        }
    }
}
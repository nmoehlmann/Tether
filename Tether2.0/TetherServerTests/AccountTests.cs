using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using System.Net.Http.Json;
using Tether2._0.Models;
using Xunit;
using System;
using System.Net.Http.Headers;
using System.Threading.Tasks;

namespace TetherServerTests
{
    public class AccountTests : BaseTestClass
    {
        public AccountTests(WebApplicationFactory<Tether2._0.Program> factory) : base(factory)
        {
        }

        [Fact]
        public async Task GetAccountById_ValidId_ReturnsOk()
        {
            int createdId = 0;
            try
            {
                var (userId, token) = await CreateAuthenticatedUserAsync();
                createdId = userId;

                // Set authorization header
                _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
                
                var response = await _client.GetAsync($"api/account/{createdId}");
                response.EnsureSuccessStatusCode();

                var account = await response.Content.ReadFromJsonAsync<Account>();
                account.Should().NotBeNull();
                account.Id.Should().Be(createdId);
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                await CleanupAsync(userId: createdId);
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
                
                // Updated to expect AuthenticationResponse instead of just Account
                var authResponse = await response.Content.ReadFromJsonAsync<AuthenticationResponse>();
                authResponse.Should().NotBeNull();
                authResponse.Account.Should().NotBeNull();
                authResponse.Account.Username.Should().Be(username);
                authResponse.Token.Should().NotBeNull();
                authResponse.ExpiresAt.Should().BeAfter(DateTime.UtcNow);
            }
            finally
            {
                await CleanupAsync(userId: createdId);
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
                created.Should().NotBeNull();
                created.Name.Should().Be("Nathan Moehlmann");
                created.Username.Should().Be($"grumpycookie_{unique}");
                
                createdId = created.Id;
            }
            finally
            {
                await CleanupAsync(userId: createdId);
            }
        }

        [Fact]
        public async Task DeleteAccount_ValidId_ReturnsOk()
        {
            int createdId = 0;
            try
            {
                var (userId, token) = await CreateAuthenticatedUserAsync();
                createdId = userId;

                // Set authorization header for deletion
                _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
                
                var response = await _client.DeleteAsync($"api/account/{createdId}");
                response.EnsureSuccessStatusCode();
                
                // No further cleanup needed, account is deleted
                createdId = 0;
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                if (createdId != 0)
                    await CleanupAsync(userId: createdId);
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
                var (userId, token) = await CreateAuthenticatedUserAsync(username);
                createdId = userId;

                // Set authorization header for update
                _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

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
                _client.DefaultRequestHeaders.Authorization = null;
                await CleanupAsync(userId: createdId);
            }
        }

        [Fact]
        public async Task GetCurrentUser_WithValidToken_ReturnsOk()
        {
            int createdId = 0;
            try
            {
                var (userId, token) = await CreateAuthenticatedUserAsync();
                createdId = userId;

                _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
                
                var response = await _client.GetAsync("api/account/me");
                response.EnsureSuccessStatusCode();

                var account = await response.Content.ReadFromJsonAsync<Account>();
                account.Should().NotBeNull();
                account.Id.Should().Be(userId);
            }
            finally
            {
                _client.DefaultRequestHeaders.Authorization = null;
                await CleanupAsync(userId: createdId);
            }
        }

        [Fact]
        public async Task TestConnection_ReturnsOk()
        {
            var response = await _client.GetAsync("api/account/test");
            response.EnsureSuccessStatusCode();

            // Read as string first to see the actual response structure
            var responseContent = await response.Content.ReadAsStringAsync();
            responseContent.Should().NotBeNullOrEmpty();
            
            // Verify the response contains expected content
            responseContent.Should().Contain("Connection successful!");
            responseContent.Should().Contain("timestamp");
        }
    }
}
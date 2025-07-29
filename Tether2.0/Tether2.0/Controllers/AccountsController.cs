using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity.Data;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Security.Claims;
using Tether2._0.Models;
using Tether2._0.Services;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/account")]
    public class AccountsController : ControllerBase
    {
        private readonly AccountsService _accountsService;
        private readonly JwtService _jwtService;

        public AccountsController(AccountsService accountsService, JwtService jwtService)
        {
            _accountsService = accountsService;
            _jwtService = jwtService;
        }

        [HttpPost("batch")]
        public ActionResult<IEnumerable<Account>> GetUsersByIds([FromBody] UserIdsRequest userIdList)
        {
            try
            {
                var accounts = _accountsService.GetUsersByIds(userIdList);
                return Ok(accounts);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("search/{searchQuery}")]
        public ActionResult<IEnumerable<Account>> SearchAccountsByName(string searchQuery)
        {
            try
            {
                var accounts = _accountsService.SearchAccountsByName(searchQuery);
                return Ok(accounts);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpPut("{accountId}")]
        [Authorize] // Require authentication for updates
        public ActionResult<Account> UpdateAccount(int accountId, [FromBody] Account updateData)
        {
            try
            {
                // Verify the user is updating their own account or is an admin
                var currentUserId = GetCurrentUserId();
                if (currentUserId != accountId)
                {
                    return Forbid("You can only update your own account");
                }

                updateData.Id = accountId;
                Account updatedAccount = _accountsService.UpdateAccount(updateData, accountId);
                return Ok(updatedAccount);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpPost]
        public ActionResult<Account> CreateAccount([FromBody] Account accountData)
        {
            try
            {
                Account account = _accountsService.CreateAccount(accountData);
                if (account.Id == -1)
                {
                    return BadRequest("Username already in use");
                }
                return Ok(account);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpDelete("{accountId}")]
        [Authorize] // Require authentication for deletion
        public ActionResult<bool> DeleteAccount(int accountId)
        {
            try
            {
                // Verify the user is deleting their own account or is an admin
                var currentUserId = GetCurrentUserId();
                if (currentUserId != accountId)
                {
                    return Forbid("You can only delete your own account");
                }

                if (_accountsService.DeleteAccount(accountId))
                {
                    return Ok(true);
                }
                else
                {
                    return BadRequest("Invalid accountId for deletion");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("{accountId}")]
        [Authorize] // Require authentication to view accounts
        public ActionResult<Account> GetAccountById(int accountId)
        {
            try
            {
                Account account = _accountsService.GetAccountById(accountId);
                return Ok(account);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpPost("authenticate")]
        public ActionResult<AuthenticationResponse> AuthenticateAccount([FromBody] Models.LoginRequest request)
        {
            try
            {
                Account account = _accountsService.AuthenticateAccount(request.Username, request.Password);
                if (account.Id == -1)
                {
                    return Unauthorized("Invalid username or password");
                }

                // Generate JWT token
                string token = _jwtService.GenerateToken(account);
                
                var response = new AuthenticationResponse
                {
                    Account = account,
                    Token = token,
                    ExpiresAt = DateTime.UtcNow.AddHours(1)
                };

                return Ok(response);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpPost("validate-token")]
        public ActionResult<AuthenticationResponse> ValidateToken([FromBody] TokenValidationRequest request)
        {
            try
            {
                var principal = _jwtService.ValidateToken(request.Token);
                if (principal == null)
                {
                    return Unauthorized("Invalid or expired token");
                }

                // Get user ID from token claims
                var userIdClaim = principal.FindFirst(ClaimTypes.NameIdentifier);
                if (userIdClaim == null || !int.TryParse(userIdClaim.Value, out int userId))
                {
                    return Unauthorized("Invalid token claims");
                }

                // Get current account data
                Account account = _accountsService.GetAccountById(userId);
                if (account == null)
                {
                    return Unauthorized("Account not found");
                }

                var response = new AuthenticationResponse
                {
                    Account = account,
                    Token = request.Token,
                    ExpiresAt = DateTime.UtcNow.AddHours(1) // You might want to extract actual expiry from token
                };

                return Ok(response);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return Unauthorized("Token validation failed");
            }
        }

        [HttpPost("refresh")]
        [Authorize]
        public ActionResult<AuthenticationResponse> RefreshToken()
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                if (currentUserId == -1)
                {
                    return Unauthorized("Invalid token");
                }

                // Get the current account
                Account account = _accountsService.GetAccountById(currentUserId);
                if (account == null)
                {
                    return Unauthorized("Account not found");
                }

                // Generate new JWT token
                string token = _jwtService.GenerateToken(account);
                
                var response = new AuthenticationResponse
                {
                    Account = account,
                    Token = token,
                    ExpiresAt = DateTime.UtcNow.AddHours(1)
                };

                return Ok(response);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("me")]
        [Authorize]
        public ActionResult<Account> GetCurrentUser()
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                if (currentUserId == -1)
                {
                    return Unauthorized("Invalid token");
                }

                Account account = _accountsService.GetAccountById(currentUserId);
                if (account == null)
                {
                    return NotFound("Account not found");
                }

                return Ok(account);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
            if (userIdClaim != null && int.TryParse(userIdClaim.Value, out int userId))
            {
                return userId;
            }
            return -1;
        }
    }
}

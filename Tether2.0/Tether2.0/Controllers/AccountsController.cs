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
        private readonly FileUploadService _fileUploadService;

        public AccountsController(AccountsService accountsService, JwtService jwtService, FileUploadService fileUploadService)
        {
            _accountsService = accountsService;
            _jwtService = jwtService;
            _fileUploadService = fileUploadService;
        }

        [HttpPost("profile-picture")]
        [Authorize]
        public async Task<ActionResult> UploadProfilePicture(IFormFile file)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                if (currentUserId == -1)
                {
                    return Unauthorized("Invalid token");
                }

                if (file == null || file.Length == 0)
                {
                    return BadRequest("No file uploaded");
                }

                // Get current account to check for existing profile picture
                var currentAccount = _accountsService.GetAccountById(currentUserId);
                
                // Delete old profile picture if it exists (defensive null check)
                if (!string.IsNullOrEmpty(currentAccount.ProfilePictureUrl))
                {
                    try
                    {
                        await _fileUploadService.DeleteProfilePictureAsync(currentAccount.ProfilePictureUrl);
                    }
                    catch (Exception ex)
                    {
                        // Log but don't fail the upload if old file deletion fails
                        Console.WriteLine($"[WARN] Failed to delete old profile picture for user {currentUserId}: {ex.Message}");
                    }
                }

                // Upload new profile picture
                var profilePictureUrl = await _fileUploadService.UploadProfilePictureAsync(file, currentUserId);

                // Update database with new URL
                var success = await _accountsService.UpdateProfilePictureAsync(currentUserId, profilePictureUrl);

                if (success)
                {
                    return Ok(new { 
                        success = true, 
                        profilePictureUrl = profilePictureUrl,
                        message = "Profile picture uploaded successfully" 
                    });
                }
                else
                {
                    return BadRequest("Failed to update profile picture in database");
                }
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpDelete("profile-picture")]
        [Authorize]
        public async Task<ActionResult> DeleteProfilePicture()
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                if (currentUserId == -1)
                {
                    return Unauthorized("Invalid token");
                }

                // Get current account
                var currentAccount = _accountsService.GetAccountById(currentUserId);
                
                if (string.IsNullOrEmpty(currentAccount.ProfilePictureUrl))
                {
                    return BadRequest("No profile picture to delete");
                }

                // Delete file
                var fileDeleted = await _fileUploadService.DeleteProfilePictureAsync(currentAccount.ProfilePictureUrl);

                // Update database (set to null)
                var dbUpdated = await _accountsService.UpdateProfilePictureAsync(currentUserId, null);

                if (dbUpdated)
                {
                    return Ok(new { 
                        success = true, 
                        message = "Profile picture deleted successfully" 
                    });
                }
                else
                {
                    return BadRequest("Failed to update database");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return StatusCode(500, "Internal server error");
            }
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
                // Debug logging for authentication requests
                var clientIP = HttpContext.Connection.RemoteIpAddress?.ToString();
                var origin = HttpContext.Request.Headers["Origin"].FirstOrDefault();
                var userAgent = HttpContext.Request.Headers["User-Agent"].FirstOrDefault();
                
                Console.WriteLine($"[AUTH] Authentication attempt:");
                Console.WriteLine($"   Username: {request.Username}");
                Console.WriteLine($"   Client IP: {clientIP}");
                Console.WriteLine($"   Origin: {origin ?? "none"}");
                Console.WriteLine($"   User-Agent: {userAgent}");

                Account account = _accountsService.AuthenticateAccount(request.Username, request.Password);
                if (account.Id == -1)
                {
                    Console.WriteLine($"[FAIL] Authentication failed for {request.Username}");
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

                Console.WriteLine($"[OK] Authentication successful for {request.Username} from {clientIP}");
                return Ok(response);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine($"[ERROR] Database exception during authentication: {ex.Message}");
                return BadRequest(ex.Message);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[ERROR] Unexpected exception during authentication: {ex.Message}");
                return StatusCode(500, "Internal server error during authentication");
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

        // Add a test endpoint to verify CORS and connectivity
        [HttpGet("test")]
        public ActionResult TestConnection()
        {
            var clientIP = HttpContext.Connection.RemoteIpAddress?.ToString();
            var origin = HttpContext.Request.Headers["Origin"].FirstOrDefault();
            
            Console.WriteLine($"[TEST] Test connection:");
            Console.WriteLine($"Client IP: {clientIP}");
            Console.WriteLine($"Origin: {origin ?? "none"}");
            
            return Ok(new 
            { 
                message = "Connection successful!", 
                clientIP = clientIP,
                origin = origin,
                timestamp = DateTime.UtcNow
            });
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

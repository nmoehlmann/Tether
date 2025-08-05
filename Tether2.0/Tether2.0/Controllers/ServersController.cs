using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Security.Claims;
using Tether2._0.Models;
using Tether2._0.Services;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/servers")]
    [Authorize] // Require authentication for all endpoints
    public class ServersController : ControllerBase
    {
        private readonly ServersService _serversService;
        private readonly FileUploadService _fileUploadService;

        public ServersController(ServersService serversService, FileUploadService fileUploadService)
        {
            _serversService = serversService;
            _fileUploadService = fileUploadService;
        }

        [HttpGet("search/{searchQuery}")]
        public ActionResult<IEnumerable<Server>> SearchServersByName(string searchQuery)
        {
            try
            {
                var servers = _serversService.SearchServersByName(searchQuery);
                return Ok(servers);
            } catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("user/{id}")]
        public ActionResult<IEnumerable<Server>> GetServersForUser(int id)
        {
            try
            {
                // Users can only get servers for themselves (basic security)
                var currentUserId = GetCurrentUserId();
                if (currentUserId != id)
                {
                    return Forbid("You can only access your own servers");
                }

                var servers = _serversService.GetServersForUser(id);
                return Ok(servers);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpPost]
        public ActionResult<Server> CreateServer([FromBody] Server serverData)
        {
            try
            {
                Console.WriteLine($"[DEBUG] Received server data: Name='{serverData.Name}', InviteOnly={serverData.InviteOnly}, HeroImgUrl='{serverData.HeroImgUrl}', IconImgUrl='{serverData.IconImgUrl}'");
                
                var created = _serversService.CreateServer(serverData);
                return Ok(created);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("{id}")]
        public ActionResult<Server> GetServerById(int id)
        {
            try
            {
                var server = _serversService.GetServerById(id);
                if (server == null)
                    return NotFound();
                return Ok(server);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet]
        public ActionResult<IEnumerable<Server>> GetAllServers()
        {
            try
            {
                var servers = _serversService.GetAllServers();
                return Ok(servers);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpPut("{id}")]
        public ActionResult<Server> UpdateServer(int id, [FromBody] Server updateData)
        {
            try
            {
                updateData.Id = id;
                var updated = _serversService.UpdateServer(updateData);
                return Ok(updated);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpDelete("{id}")]
        public ActionResult<bool> DeleteServer(int id)
        {
            try
            {
                if (_serversService.DeleteServer(id))
                {
                    return Ok(true);
                }
                else
                {
                    return BadRequest("Invalid server id for deletion");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpPost("{serverId}/hero-image")]
        [Authorize]
        public async Task<ActionResult> UploadServerHeroImage(int serverId, IFormFile file)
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

                // Get current server to check permissions and existing image
                var currentServer = _serversService.GetServerById(serverId);
                if (currentServer == null)
                {
                    return NotFound("Server not found");
                }

                // TODO: Add permission check - only admins should be able to edit server images

                // Delete old hero image if it exists
                if (!string.IsNullOrEmpty(currentServer.HeroImgUrl))
                {
                    try
                    {
                        await _fileUploadService.DeleteServerImageAsync(currentServer.HeroImgUrl);
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"[WARN] Failed to delete old hero image for server {serverId}: {ex.Message}");
                    }
                }

                // Upload new hero image
                var heroImageUrl = await _fileUploadService.UploadServerHeroImageAsync(file, serverId);
                
                // Update server with new hero image URL
                var updateSuccess = await _serversService.UpdateServerHeroImageAsync(serverId, heroImageUrl);
                
                if (!updateSuccess)
                {
                    // If database update failed, clean up uploaded file
                    await _fileUploadService.DeleteServerImageAsync(heroImageUrl);
                    return StatusCode(500, "Failed to update server hero image");
                }

                return Ok(new { heroImageUrl = heroImageUrl });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[ERROR] Failed to upload server hero image: {ex.Message}");
                return StatusCode(500, ex.Message);
            }
        }

        [HttpPost("{serverId}/icon-image")]
        [Authorize]
        public async Task<ActionResult> UploadServerIconImage(int serverId, IFormFile file)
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

                // Get current server to check permissions and existing image
                var currentServer = _serversService.GetServerById(serverId);
                if (currentServer == null)
                {
                    return NotFound("Server not found");
                }

                // TODO: Add permission check - only admins should be able to edit server images

                // Delete old icon image if it exists
                if (!string.IsNullOrEmpty(currentServer.IconImgUrl))
                {
                    try
                    {
                        await _fileUploadService.DeleteServerImageAsync(currentServer.IconImgUrl);
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"[WARN] Failed to delete old icon image for server {serverId}: {ex.Message}");
                    }
                }

                // Upload new icon image
                var iconImageUrl = await _fileUploadService.UploadServerIconImageAsync(file, serverId);
                
                // Update server with new icon image URL
                var updateSuccess = await _serversService.UpdateServerIconImageAsync(serverId, iconImageUrl);
                
                if (!updateSuccess)
                {
                    // If database update failed, clean up uploaded file
                    await _fileUploadService.DeleteServerImageAsync(iconImageUrl);
                    return StatusCode(500, "Failed to update server icon image");
                }

                return Ok(new { iconImageUrl = iconImageUrl });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[ERROR] Failed to upload server icon image: {ex.Message}");
                return StatusCode(500, ex.Message);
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
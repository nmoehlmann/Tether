using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Tether2._0.Models;
using Tether2._0.Services;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/servermembers")]
    public class ServerMembersController : ControllerBase
    {
        private readonly ServerMembersService _service;

        public ServerMembersController(ServerMembersService service)
        {
            _service = service;
        }

        [HttpPost]
        public ActionResult<ServerMember> AddMember([FromBody] ServerMember member)
        {
            try
            {
                var created = _service.AddMember(member);
                return Ok(created);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("{id}")]
        public ActionResult<ServerMember> GetMemberById(int id)
        {
            try
            {
                var member = _service.GetMemberById(id);
                if (member == null)
                    return NotFound();
                return Ok(member);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("server/{serverId}")]
        public ActionResult<IEnumerable<ServerMember>> GetMembersForServer(int serverId)
        {
            try
            {
                var members = _service.GetMembersForServer(serverId);
                return Ok(members);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("account/{accountId}")]
        public ActionResult<IEnumerable<ServerMember>> GetMembershipsForAccount(int accountId)
        {
            try
            {
                var memberships = _service.GetMembershipsForAccount(accountId);
                return Ok(memberships);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpPut("{id}")]
        public ActionResult<ServerMember> UpdateMember(int id, [FromBody] ServerMember update)
        {
            try
            {
                update.Id = id;
                var updated = _service.UpdateMember(update);
                return Ok(updated);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpDelete("{id}")]
        public ActionResult<bool> RemoveMember(int id)
        {
            try
            {
                if (_service.RemoveMember(id))
                    return Ok(true);
                return BadRequest("Invalid server member id for deletion");
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpDelete("server/{serverId}/user/{userId}")]
        public ActionResult<bool> RemoveMember(int serverId, int userId)
        {
            try
            {
                if (_service.RemoveMember(serverId, userId))
                    return Ok(true);
                return BadRequest("Invalid serverId or userId for deletion");
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("server/{serverId}/user/{userId}")]
        public ActionResult<ServerMember> GetMember(int serverId, int userId)
        {
            try
            {
                ServerMember member = _service.GetMember(serverId, userId);
                return Ok(member);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }
    }
}
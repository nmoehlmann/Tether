using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Tether2._0.Models;
using Tether2._0.Services;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/servers")]
    public class ServersController : ControllerBase
    {
        private readonly ServersService _serversService;

        public ServersController(ServersService serversService)
        {
            _serversService = serversService;
        }

        [HttpGet("user/{id}")]
        public ActionResult<IEnumerable<Server>> GetServersForUser(int id)
        {
            try
            {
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
    }
}
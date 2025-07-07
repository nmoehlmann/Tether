using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Tether2._0.Models;
using Tether2._0.Services;
using System.Collections.Generic;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/channels")]
    public class ChannelsController : ControllerBase
    {
        private readonly ChannelsService _cs;
        public ChannelsController(ChannelsService cs)
        {
            _cs = cs;
        }

        // Get channels for server
        [HttpGet("server/{id}")]
        public ActionResult<IEnumerable<Channel>> GetChannelsForServer(int id)
        {
            try
            {
                var channels = _cs.GetChannelsForServer(id);
                return Ok(channels);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        // Create channel
        [HttpPost]
        public ActionResult<Channel> CreateChannel([FromBody] Channel channel)
        {
            try
            {
                var created = _cs.CreateChannel(channel);
                return Ok(created);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        // Update channel
        [HttpPut("{id}")]
        public ActionResult<Channel> UpdateChannel(int id, [FromBody] Channel channel)
        {
            try
            {
                channel.Id = id;
                var updated = _cs.UpdateChannel(channel);
                return Ok(updated);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        // Delete channel
        [HttpDelete("{id}")]
        public ActionResult DeleteChannel(int id)
        {
            try
            {
                var deleted = _cs.DeleteChannel(id);
                if (deleted)
                    return Ok();
                return NotFound();
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }
    }
}
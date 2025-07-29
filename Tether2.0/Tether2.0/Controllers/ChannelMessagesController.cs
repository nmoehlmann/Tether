using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Tether2._0.Models;
using Tether2._0.Services;
using System.Collections.Generic;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/channelmessages")]
    public class ChannelMessagesController : ControllerBase
    {
        private readonly ChannelMessagesService _service;

        public ChannelMessagesController(ChannelMessagesService service)
        {
            _service = service;
        }

        // Get all messages for a channel
        [HttpGet("channel/{channelId}")]
        public ActionResult<IEnumerable<ChannelMessageWithSender>> GetMessagesForChannel(int channelId)
        {
            try
            {
                var messages = _service.GetMessagesForChannel(channelId);
                return Ok(messages);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Get a single message by id
        [HttpGet("{id}")]
        public ActionResult<ChannelMessage> GetMessageById(int id)
        {
            try
            {
                var message = _service.GetMessageById(id);
                if (message == null)
                    return NotFound();
                return Ok(message);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Create a new message
        [HttpPost]
        public ActionResult<ChannelMessageWithSender> CreateMessage([FromBody] ChannelMessage message)
        {
            try
            {
                var created = _service.CreateMessage(message);
                return Ok(created);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Update a message
        [HttpPut("{id}")]
        public ActionResult<ChannelMessage> UpdateMessage(int id, [FromBody] ChannelMessage message)
        {
            try
            {
                message.Id = id;
                var updated = _service.UpdateMessage(message);
                if (updated == null)
                    return NotFound();
                return Ok(updated);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Delete a message
        [HttpDelete("{id}")]
        public ActionResult DeleteMessage(int id)
        {
            try
            {
                var deleted = _service.DeleteMessage(id);
                if (!deleted)
                    return NotFound();
                return Ok();
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}
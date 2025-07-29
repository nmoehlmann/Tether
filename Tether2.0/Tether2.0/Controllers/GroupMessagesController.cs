using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Tether2._0.Models;
using Tether2._0.Services;
using System.Collections.Generic;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/groupmessages")]
    public class GroupMessagesController : ControllerBase
    {
        private readonly GroupMessagesService _service;

        public GroupMessagesController(GroupMessagesService service)
        {
            _service = service;
        }

        // Get all messages for a group chat
        [HttpGet("groupchat/{groupChatId}")]
        public ActionResult<IEnumerable<GroupMessageWithSender>> GetMessagesForGroupChat(int groupChatId)
        {
            try
            {
                var messages = _service.GetMessagesForGroupChat(groupChatId);
                return Ok(messages);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Get a single message by id
        [HttpGet("{id}")]
        public ActionResult<GroupMessage> GetMessageById(int id)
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
        public ActionResult<GroupMessageWithSender> CreateMessage([FromBody] GroupMessage message)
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
        public ActionResult<GroupMessage> UpdateMessage(int id, [FromBody] GroupMessage message)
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
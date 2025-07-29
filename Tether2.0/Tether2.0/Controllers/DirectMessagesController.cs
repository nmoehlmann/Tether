using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Tether2._0.Models;
using Tether2._0.Services;
using System.Collections.Generic;
using System.Security.Claims;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/directmessages")]
    [Authorize] // Require authentication for all message operations
    public class DirectMessagesController : ControllerBase
    {
        private readonly DirectMessagesService _service;

        public DirectMessagesController(DirectMessagesService service)
        {
            _service = service;
        }

        // Get all messages for a thread with sender information
        [HttpGet("thread/{threadId}")]
        public ActionResult<IEnumerable<DirectMessageWithSender>> GetMessagesForThread(int threadId)
        {
            try
            {
                var messages = _service.GetMessagesForThread(threadId);
                return Ok(messages);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Get a single message by id
        [HttpGet("{id}")]
        public ActionResult<DirectMessage> GetMessageById(int id)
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
        public ActionResult<DirectMessageWithSender> CreateMessage([FromBody] DirectMessage message)
        {
            try
            {
                // Verify the user is the sender of the message
                var currentUserId = GetCurrentUserId();
                if (message.SenderId != currentUserId)
                {
                    return Forbid("You can only create messages as yourself");
                }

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
        public ActionResult<DirectMessage> UpdateMessage(int id, [FromBody] DirectMessage message)
        {
            try
            {
                // First get the existing message to verify ownership
                var existingMessage = _service.GetMessageById(id);
                if (existingMessage == null)
                    return NotFound();

                // Verify the user is the sender of the message
                var currentUserId = GetCurrentUserId();
                if (existingMessage.SenderId != currentUserId)
                {
                    return Forbid("You can only update your own messages");
                }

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
                // First get the message to verify ownership
                var message = _service.GetMessageById(id);
                if (message == null)
                    return NotFound();

                // Verify the user is the sender of the message
                var currentUserId = GetCurrentUserId();
                if (message.SenderId != currentUserId)
                {
                    return Forbid("You can only delete your own messages");
                }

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
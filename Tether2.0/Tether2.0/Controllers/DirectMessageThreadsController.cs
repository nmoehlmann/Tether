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
    [Route("api/directmessagethreads")]
    [Authorize] // Require authentication for all thread operations
    public class DirectMessageThreadsController : ControllerBase
    {
        private readonly DirectMessageThreadsService _service;

        public DirectMessageThreadsController(DirectMessageThreadsService service)
        {
            _service = service;
        }

        // Get all threads for a user
        [HttpGet("user/{userId}")]
        public ActionResult<IEnumerable<DirectMessageThreadWithParticipant>> GetThreadsForUser(int userId)
        {
            try
            {
                // Verify the user is accessing their own threads
                var currentUserId = GetCurrentUserId();
                if (currentUserId != userId)
                {
                    return Forbid("You can only access your own direct message threads");
                }

                var threads = _service.GetThreadsForUser(userId);
                return Ok(threads);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Get a single thread by id
        [HttpGet("{id}")]
        public ActionResult<DirectMessageThread> GetThreadById(int id)
        {
            try
            {
                var thread = _service.GetThreadById(id);
                if (thread == null)
                    return NotFound();

                // Verify the user is part of this thread
                var currentUserId = GetCurrentUserId();
                if (thread.UserOneId != currentUserId && thread.UserTwoId != currentUserId)
                {
                    return Forbid("You can only access threads you are part of");
                }

                return Ok(thread);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Create a new thread
        [HttpPost]
        public ActionResult<DirectMessageThread> CreateThread([FromBody] DirectMessageThread thread)
        {
            try
            {
                // Verify the user is creating a thread they are part of
                var currentUserId = GetCurrentUserId();
                if (thread.UserOneId != currentUserId && thread.UserTwoId != currentUserId)
                {
                    return Forbid("You can only create threads you are part of");
                }

                var created = _service.CreateThread(thread);
                return Ok(created);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Delete a thread
        [HttpDelete("{id}")]
        public ActionResult DeleteThread(int id)
        {
            try
            {
                // First get the thread to verify ownership
                var thread = _service.GetThreadById(id);
                if (thread == null)
                    return NotFound();

                // Verify the user is part of this thread
                var currentUserId = GetCurrentUserId();
                if (thread.UserOneId != currentUserId && thread.UserTwoId != currentUserId)
                {
                    return Forbid("You can only delete threads you are part of");
                }

                var deleted = _service.DeleteThread(id);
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
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Tether2._0.Models;
using Tether2._0.Services;
using System.Collections.Generic;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/directmessagethreads")]
    public class DirectMessageThreadsController : ControllerBase
    {
        private readonly DirectMessageThreadsService _service;

        public DirectMessageThreadsController(DirectMessageThreadsService service)
        {
            _service = service;
        }

        // Get all threads for a user
        [HttpGet("user/{userId}")]
        public ActionResult<IEnumerable<DirectMessageThread>> GetThreadsForUser(int userId)
        {
            try
            {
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
    }
}
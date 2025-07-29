using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Tether2._0.Models;
using Tether2._0.Services;
using System.Collections.Generic;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/groupchats")]
    public class GroupChatsController : ControllerBase
    {
        private readonly GroupChatsService _service;

        public GroupChatsController(GroupChatsService service)
        {
            _service = service;
        }

        [HttpGet]
        public ActionResult<IEnumerable<GroupChat>> GetAllGroupChats()
        {
            try
            {
                var chats = _service.GetAllGroupChats();
                return Ok(chats);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("search/{searchQuery}")]
        public ActionResult<IEnumerable<GroupChat>> SearchGroupChatsByName(string searchQuery)
        {
            try
            {
                var chats = _service.SearchGroupChatsByName(searchQuery);
                return Ok(chats);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        } 

        // Get all group chats for a user
        [HttpGet("user/{userId}")]
        public ActionResult<IEnumerable<GroupChat>> GetGroupChatsForUser(int userId)
        {
            try
            {
                var chats = _service.GetGroupChatsForUser(userId);
                return Ok(chats);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Get a single group chat by id
        [HttpGet("{id}")]
        public ActionResult<GroupChat> GetGroupChatById(int id)
        {
            try
            {
                var chat = _service.GetGroupChatById(id);
                if (chat == null)
                    return NotFound();
                return Ok(chat);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Create a new group chat
        [HttpPost]
        public ActionResult<GroupChat> CreateGroupChat([FromBody] GroupChat chat)
        {
            try
            {
                var created = _service.CreateGroupChat(chat);
                return Ok(created);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Update a group chat
        [HttpPut("{id}")]
        public ActionResult<GroupChat> UpdateGroupChat(int id, [FromBody] GroupChat chat)
        {
            try
            {
                chat.Id = id;
                var updated = _service.UpdateGroupChat(chat);
                if (updated == null)
                    return NotFound();
                return Ok(updated);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Delete a group chat
        [HttpDelete("{id}")]
        public ActionResult DeleteGroupChat(int id)
        {
            try
            {
                var deleted = _service.DeleteGroupChat(id);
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
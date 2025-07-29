using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Tether2._0.Models;
using Tether2._0.Services;
using System.Collections.Generic;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/groupchatmembers")]
    public class GroupChatMembersController : ControllerBase
    {
        private readonly GroupChatMembersService _service;

        public GroupChatMembersController(GroupChatMembersService service)
        {
            _service = service;
        }

        // Get all members for a group chat
        [HttpGet("groupchat/{groupChatId}")]
        public ActionResult<IEnumerable<GroupChatMember>> GetMembersForGroupChat(int groupChatId)
        {
            try
            {
                var members = _service.GetMembersForGroupChat(groupChatId);
                return Ok(members);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Get all group chats for a user
        [HttpGet("user/{userId}")]
        public ActionResult<IEnumerable<GroupChatMember>> GetMembershipsForUser(int userId)
        {
            try
            {
                var memberships = _service.GetMembershipsForUser(userId);
                return Ok(memberships);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Get a single group chat member by id
        [HttpGet("{id}")]
        public ActionResult<GroupChatMember> GetMemberById(int id)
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
                return BadRequest(ex.Message);
            }
        }

        // Add a member to a group chat
        [HttpPost]
        public ActionResult<GroupChatMember> AddMember([FromBody] GroupChatMember member)
        {
            try
            {
                var created = _service.AddMember(member);
                return Ok(created);
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // Remove a member from a group chat
        [HttpDelete("{id}")]
        public ActionResult RemoveMember(int id)
        {
            try
            {
                var deleted = _service.RemoveMember(id);
                if (!deleted)
                    return NotFound();
                return Ok();
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpDelete("groupchat/{chatId}/user/{userId}")]
        public ActionResult RemoveMember(int chatId, int userId)
        {
            try
            {
                var deleted = _service.RemoveMember(chatId, userId);
                if (!deleted)
                {
                    return NotFound();
                }
                return Ok();
            }
            catch (NpgsqlException ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}
using Microsoft.AspNetCore.Mvc;
using Tether2._0.Models;
using Tether2._0.Services;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/friendships")]
    public class FriendshipsController : ControllerBase
    {
        private readonly FriendshipsService _friendshipsService;

        public FriendshipsController(FriendshipsService friendshipsService)
        {
            _friendshipsService = friendshipsService;
        }

        // CREATE: Add a new friendship
        [HttpPost]
        public ActionResult<Friendship> CreateFriendship([FromBody] Friendship friendship)
        {
            try
            {
                var created = _friendshipsService.CreateFriendship(friendship);
                return CreatedAtAction(nameof(GetFriendshipById), new { id = created.Id }, created);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        // READ: Get all friendships
        [HttpGet]
        public ActionResult<IEnumerable<Friendship>> GetAllFriendships()
        {
            try
            {
                var friendships = _friendshipsService.GetAllFriendships();
                return Ok(friendships);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        // READ: Get a specific friendship by ID
        [HttpGet("{id}")]
        public ActionResult<Friendship> GetFriendshipById(int id)
        {
            try
            {
                var friendship = _friendshipsService.GetFriendshipById(id);
                if (friendship == null)
                    return NotFound();
                return Ok(friendship);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        // READ: Get all friendships for a specific user
        [HttpGet("user/{userId}")]
        public ActionResult<IEnumerable<FriendshipWithFriend>> GetFriendshipsForUser(int userId)
        {
            try
            {
                var friendships = _friendshipsService.GetFriendshipsForUser(userId);
                return Ok(friendships);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        // UPDATE: Update a friendship (if you have updatable fields)
        [HttpPut("{id}")]
        public ActionResult<Friendship> UpdateFriendship(int id, [FromBody] Friendship updated)
        {
            try
            {
                var friendship = _friendshipsService.UpdateFriendship(id, updated);
                if (friendship == null)
                    return NotFound();
                return Ok(friendship);
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        // DELETE: Remove a friendship
        [HttpDelete("{id}")]
        public IActionResult DeleteFriendship(int id)
        {
            try
            {
                var success = _friendshipsService.DeleteFriendship(id);
                if (!success)
                    return NotFound();
                return NoContent();
            }
            catch (Exception ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }
    }
}
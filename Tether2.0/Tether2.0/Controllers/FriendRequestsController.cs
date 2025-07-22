using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Tether2._0.Models;
using Tether2._0.Services;

namespace Tether2._0.Controllers
{
    [ApiController]
    [Route("api/friendrequests")]
    public class FriendRequestsController : ControllerBase
    {
        private readonly FriendRequestsService _friendRequestsService;

        public FriendRequestsController(FriendRequestsService friendRequestsService)
        {
            _friendRequestsService = friendRequestsService;
        }

        [HttpPost]
        public ActionResult<FriendRequest> CreateFriendRequest([FromBody] FriendRequest request)
        {
            try
            {
                var created = _friendRequestsService.CreateFriendRequest(request);
                return Ok(created);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("{id}")]
        public ActionResult<FriendRequest> GetFriendRequestById(int id)
        {
            try
            {
                var request = _friendRequestsService.GetFriendRequestById(id);
                return Ok(request);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("user/{userId}/received")]
        public ActionResult<FriendRequestWithSender> GetReceivedFriendRequestsForUser(int userId)
        {
            try
            {
                var requests = _friendRequestsService.GetReceivedFriendRequestForUser(userId);
                return Ok(requests);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("user/{userId}/sent")]
        public ActionResult<FriendRequestWithReceiver> GetSentFriendRequestsForUser(int userId)
        {
            try
            {
                var requests = _friendRequestsService.GetSentFriendRequestForUser(userId);
                return Ok(requests);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("user/{userId}")]
        public ActionResult GetFriendRequestsForUser(int userId)
        {
            try
            {
                var requests = _friendRequestsService.GetFriendRequestsForUser(userId);
                return Ok(requests);
            }
            catch (NpgsqlException ex)
            {
                Console.WriteLine("Exception: " + ex);
                return BadRequest(ex.Message);
            }
        }

        [HttpDelete("{id}")]
        public ActionResult<bool> DeleteFriendRequest(int id)
        {
            try
            {
                if (_friendRequestsService.DeleteFriendRequest(id))
                {
                    return Ok(true);
                }
                else
                {
                    return BadRequest("Invalid friend request id for deletion");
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
using Tether2._0.Models;
using Tether2._0.Repositories;

namespace Tether2._0.Services
{
    public class FriendRequestsService
    {
        private readonly FriendshipsService _friendshipsService;
        private readonly FriendRequestsRepository _friendRequestsRepo;
        public FriendRequestsService(FriendshipsService friendshipsService, FriendRequestsRepository friendRequestsRepository)
        {
            _friendshipsService = friendshipsService;
            _friendRequestsRepo = friendRequestsRepository;
        }
        internal object CreateFriendRequest(FriendRequest request)
        {
            // Make sure friendship doesnt exist first (cannot send friend a request)
            bool friendshipExists = _friendshipsService
                .GetFriendshipsForUser(request.Sender_id)
                .Any(f => (f.User_one_id == request.Sender_id && f.User_two_id == request.Receiver_id) ||
                    (f.User_one_id == request.Receiver_id && f.User_two_id == request.Sender_id));

            if (friendshipExists)
                throw new InvalidOperationException("Cannot send a friend request to an existing friend");

            // Check if a pending request already exists
            var existingRequests = _friendRequestsRepo.GetFriendRequestsForUser(request.Sender_id)
                .Concat(_friendRequestsRepo.GetFriendRequestsForUser(request.Receiver_id));
            if (existingRequests.Any(r =>
                (r.Sender_id == request.Sender_id && r.Receiver_id == request.Receiver_id) ||
                (r.Sender_id == request.Receiver_id && r.Receiver_id == request.Sender_id)))
            {
                throw new InvalidOperationException("A friend request already exists between these users.");
            }

            return _friendRequestsRepo.CreateFriendRequest(request);
        }

        public object GetReceivedFriendRequestForUser(int userId)
        {
            return _friendRequestsRepo.GetReceivedFriendRequestsForUser(userId);
        }
        public object GetSentFriendRequestForUser(int userId)
        {
            return _friendRequestsRepo.GetSentFriendRequestsForUser(userId);
        }

        public bool DeleteFriendRequest(int id)
        {
            return _friendRequestsRepo.DeleteFriendRequest(id);
        }

        public FriendRequest GetFriendRequestById(int id)
        {
            return _friendRequestsRepo.GetFriendRequestById(id);
        }

        // Returns an object with sent and received requests for a user
        public object GetFriendRequestsForUser(int userId)
        {
            var allRequests = _friendRequestsRepo.GetFriendRequestsForUser(userId);

            var sent = allRequests.Where(r => r.Sender_id == userId).ToList();
            var received = allRequests.Where(r => r.Receiver_id == userId).ToList();

            return new
            {
                Sent = sent,
                Received = received
            };
        }
    }
}

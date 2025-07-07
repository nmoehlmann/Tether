using Tether2._0.Models;
using Tether2._0.Repositories;

namespace Tether2._0.Services
{
    public class FriendshipsService
    {
        private readonly FriendshipsRepository _repo;

        public FriendshipsService(FriendshipsRepository repo)
        {
            _repo = repo;
        }

        public Friendship CreateFriendship(Friendship friendship)
        {
            var created = _repo.CreateFriendship(friendship);
            if (created.Id == -1)
                throw new Exception("Failed to create friendship or friendship already exists.");
            return created;
        }

        public IEnumerable<Friendship> GetAllFriendships()
        {
            return _repo.GetAllFriendships();
        }

        public Friendship GetFriendshipById(int id)
        {
            var friendship = _repo.GetFriendshipById(id);
            if (friendship == null)
                throw new Exception($"Friendship with id {id} not found.");
            return friendship;
        }

        public IEnumerable<Friendship> GetFriendshipsForUser(int userId)
        {
            return _repo.GetFriendshipsForUser(userId);
        }

        public Friendship UpdateFriendship(int id, Friendship updated)
        {
            var friendship = _repo.UpdateFriendship(id, updated);
            if (friendship == null)
                throw new Exception($"Failed to update friendship with id {id}.");
            return friendship;
        }

        public bool DeleteFriendship(int id)
        {
            return _repo.DeleteFriendship(id);
        }
    }
}

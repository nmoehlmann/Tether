
using Tether2._0.Models;
using Tether2._0.Repositories;

namespace Tether2._0.Services
{
    public class DirectMessageThreadsService
    {
        private readonly DirectMessageThreadsRepository _repo;
        public DirectMessageThreadsService(DirectMessageThreadsRepository repo)
        {
            _repo = repo;
        }
        internal object CreateThread(DirectMessageThread thread)
        {
            return _repo.CreateThread(thread);
        }

        internal bool DeleteThread(int id)
        {
            return _repo.DeleteThread(id);
        }

        internal object GetThreadById(int id)
        {
            return _repo.GetThreadById(id);
        }

        internal object GetThreadsForUser(int userId)
        {
            return _repo.GetThreadsForUser(userId);
        }
    }
}

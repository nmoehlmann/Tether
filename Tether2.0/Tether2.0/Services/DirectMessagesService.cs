using Tether2._0.Models;
using Tether2._0.Repositories;

namespace Tether2._0.Services
{
    public class DirectMessagesService
    {
        private readonly DirectMessagesRepository _repo;
        public DirectMessagesService(DirectMessagesRepository repo)
        {
            _repo = repo;
        }

        internal object CreateMessage(DirectMessage message)
        {
            return _repo.CreateMessage(message);
        }

        internal bool DeleteMessage(int id)
        {
            return _repo.DeleteMessage(id);
        }

        internal object GetMessageById(int id)
        {
            return _repo.GetMessageById(id);
        }

        internal object GetMessagesForThread(int threadId)
        {
            return _repo.GetMessagesForThread(threadId);
        }

        internal object UpdateMessage(DirectMessage message)
        {
            return _repo.UpdateMessage(message);
        }
    }
}

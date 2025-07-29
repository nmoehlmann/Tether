using System.Collections.Generic;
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

        internal DirectMessageWithSender CreateMessage(DirectMessage message)
        {
            return _repo.CreateMessageWithSender(message);
        }

        internal bool DeleteMessage(int id)
        {
            return _repo.DeleteMessage(id);
        }

        internal DirectMessage GetMessageById(int id)
        {
            return _repo.GetMessageById(id);
        }

        internal IEnumerable<DirectMessageWithSender> GetMessagesForThread(int threadId)
        {
            return _repo.GetMessagesForThread(threadId);
        }

        internal DirectMessage UpdateMessage(DirectMessage message)
        {
            return _repo.UpdateMessage(message);
        }
    }
}

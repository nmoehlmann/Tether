using Tether2._0.Models;
using Tether2._0.Repositories;

namespace Tether2._0.Services
{
    public class GroupMessagesService
    {
        private readonly GroupMessagesRepository _repo;
        public GroupMessagesService(GroupMessagesRepository repo)
        {
            _repo = repo;
        }

        internal GroupMessageWithSender CreateMessage(GroupMessage message)
        {
            return _repo.CreateMessageWithSender(message);
        }

        internal bool DeleteMessage(int id)
        {
            return _repo.DeleteMessage(id);
        }

        internal object GetMessageById(int id)
        {
            return _repo.GetMessageById(id);
        }

        internal object GetMessagesForGroupChat(int groupChatId)
        {
            return _repo.GetMessagesForGroupChat(groupChatId);
        }

        internal object UpdateMessage(GroupMessage message)
        {
            return _repo.UpdateMessage(message);
        }
    }
}

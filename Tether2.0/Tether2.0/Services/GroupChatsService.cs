using Tether2._0.Models;
using Tether2._0.Repositories;

namespace Tether2._0.Services
{
    public class GroupChatsService
    {
        private readonly GroupChatsRepository _repo;
        public GroupChatsService(GroupChatsRepository repo)
        {
            _repo = repo;
        }

        internal object CreateGroupChat(GroupChat chat)
        {
            return _repo.CreateGroupChat(chat);
        }

        internal bool DeleteGroupChat(int id)
        {
            return _repo.DeleteGroupChat(id);
        }

        internal object GetAllGroupChats()
        {
            return _repo.GetAllGroupChats();
        }

        internal object GetGroupChatById(int id)
        {
            return _repo.GetGroupChatById(id);
        }

        internal object GetGroupChatsForUser(int userId)
        {
            return _repo.GetGroupChatsForUser(userId);
        }

        internal object SearchGroupChatsByName(string searchQuery)
        {
            return _repo.SearchGroupChatsByName(searchQuery);
        }

        internal object UpdateGroupChat(GroupChat chat)
        {
            return _repo.UpdateGroupChat(chat);
        }
    }
}

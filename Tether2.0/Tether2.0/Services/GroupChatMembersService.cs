
using Tether2._0.Models;
using Tether2._0.Repositories;

namespace Tether2._0.Services
{
    public class GroupChatMembersService
    {
        private readonly GroupChatMembersRepository _repo;
        public GroupChatMembersService(GroupChatMembersRepository repo)
        {
            _repo = repo;
        }
        internal object AddMember(GroupChatMember member)
        {
            return _repo.AddMember(member);
        }

        internal object GetMemberById(int id)
        {
            return _repo.GetMemberById(id);
        }

        internal object GetMembersForGroupChat(int groupChatId)
        {
            return _repo.GetMembersForGroupChat(groupChatId);
        }

        internal object GetMembershipsForUser(int userId)
        {
            return _repo.GetMembershipsForUser(userId);
        }

        internal bool RemoveMember(int id)
        {
            return _repo.RemoveMember(id);
        }

        internal bool RemoveMember(int chatId, int userId)
        {
            return _repo.RemoveMember(chatId, userId);
        }
    }
}

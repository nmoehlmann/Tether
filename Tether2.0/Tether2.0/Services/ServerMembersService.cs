using Tether2._0.Models;
using Tether2._0.Repositories;
using System.Collections.Generic;

namespace Tether2._0.Services
{
    public class ServerMembersService
    {
        private readonly ServerMembersRepository _repo;

        public ServerMembersService(ServerMembersRepository repo)
        {
            _repo = repo;
        }

        public ServerMember AddMember(ServerMember member)
        {
            return _repo.AddMember(member);
        }

        public ServerMember GetMemberById(int id)
        {
            return _repo.GetMemberById(id);
        }

        public IEnumerable<ServerMember> GetMembersForServer(int serverId)
        {
            return _repo.GetMembersForServer(serverId);
        }

        public IEnumerable<ServerMember> GetMembershipsForAccount(int accountId)
        {
            return _repo.GetMembershipsForAccount(accountId);
        }

        public ServerMember UpdateMember(ServerMember update)
        {
            return _repo.UpdateMember(update);
        }

        public bool RemoveMember(int id)
        {
            return _repo.RemoveMember(id);
        }

        public bool RemoveMember(int serverId, int userId)
        {
            return _repo.RemoveMember(serverId, userId);
        }

        internal ServerMember GetMember(int serverId, int userId)
        {
            return _repo.GetMember(serverId, userId);
        }
    }
}
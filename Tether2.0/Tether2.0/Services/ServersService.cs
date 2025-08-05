using Tether2._0.Models;
using Tether2._0.Repositories;
using System.Collections.Generic;

namespace Tether2._0.Services
{
    public class ServersService
    {
        private readonly ServersRepository _repo;

        public ServersService(ServersRepository repo)
        {
            _repo = repo;
        }

        public IEnumerable<Server> GetServersForUser(int id)
        {
            return _repo.GetServersForUser(id);
        }

        public Server CreateServer(Server server)
        {
            return _repo.CreateServer(server);
        }

        public Server GetServerById(int id)
        {
            return _repo.GetServerById(id);
        }

        public IEnumerable<Server> GetAllServers()
        {
            return _repo.GetAllServers();
        }

        public Server UpdateServer(Server server)
        {
            return _repo.UpdateServer(server);
        }

        public bool DeleteServer(int id)
        {
            return _repo.DeleteServer(id);
        }

        public async Task<bool> UpdateServerHeroImageAsync(int serverId, string heroImageUrl)
        {
            return await _repo.UpdateServerHeroImageAsync(serverId, heroImageUrl);
        }

        public async Task<bool> UpdateServerIconImageAsync(int serverId, string iconImageUrl)
        {
            return await _repo.UpdateServerIconImageAsync(serverId, iconImageUrl);
        }

        internal object SearchServersByName(string searchQuery)
        {
            return _repo.SearchServersByName(searchQuery);
        }
    }
}
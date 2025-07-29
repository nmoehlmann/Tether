using Tether2._0.Models;
using Tether2._0.Repositories;
using System.Collections.Generic;

namespace Tether2._0.Services
{
    public class ChannelsService
    {
        private readonly ChannelsRepository _repo;
        public ChannelsService(ChannelsRepository repo)
        {
            _repo = repo;
        }

        internal IEnumerable<Channel> GetChannelsForServer(int id)
        {
            return _repo.GetChannelsForServer(id);
        }

        internal Channel GetChannelById(int id)
        {
            return _repo.GetChannelById(id);
        }

        internal Channel CreateChannel(Channel channel)
        {
            return _repo.CreateChannel(channel);
        }

        internal Channel UpdateChannel(Channel channel)
        {
            return _repo.UpdateChannel(channel);
        }

        internal bool DeleteChannel(int id)
        {
            return _repo.DeleteChannel(id);
        }

        // Helper method to get server ID from channel ID
        internal int GetServerIdFromChannelId(int channelId)
        {
            var channel = _repo.GetChannelById(channelId);
            return channel?.Server_id ?? -1;
        }
    }
}
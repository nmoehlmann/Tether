using Tether2._0.Models;
using Tether2._0.Repositories;

namespace Tether2._0.Services
{
    public class ChannelMessagesService
    {
        private readonly ChannelMessagesRepository _repo;
        public ChannelMessagesService(ChannelMessagesRepository repo)
        {
            _repo = repo;
        }

        internal ChannelMessageWithSender CreateMessage(ChannelMessage message)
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

        internal object GetMessagesForChannel(int channelId)
        {
            return _repo.GetMessagesForChannel(channelId);
        }

        internal object UpdateMessage(ChannelMessage message)
        {
            return _repo.UpdateMessage(message);
        }
    }
}

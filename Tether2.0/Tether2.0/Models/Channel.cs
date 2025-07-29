namespace Tether2._0.Models
{
    public class Channel
    {
        public int Id { get; set; }
        public int Server_id { get; set; }
        public string Name { get; set; }
        public bool IsPrivate { get; set; }
        public string Type { get; set; } = "text"; // Default to text, can be "text" or "voice"
    }

    public class VoiceChannelState
    {
        public int ChannelId { get; set; }
        public List<int> UsersInChannel { get; set; } = new();
        public DateTime LastActivity { get; set; } = DateTime.UtcNow;
    }

    public class VoiceChannelUser
    {
        public int UserId { get; set; }
        public int VoiceChannelId { get; set; }
        public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
        public bool IsMuted { get; set; } = false;
        public bool IsDeafened { get; set; } = false;
    }
}

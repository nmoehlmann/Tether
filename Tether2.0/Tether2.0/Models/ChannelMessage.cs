namespace Tether2._0.Models
{
    public class ChannelMessage
    {
        public int Id { get; set; }
        public int ChannelId { get; set; }
        public int SenderId { get; set; }
        public string? Content { get; set; }
        public string? EmbedUrl { get; set; }
        public string? EmbedType { get; set; }
        public string? EmbedTitle { get; set; }
        public DateTime SentAt { get; set; }
    }

    public class ChannelMessageWithSender : ChannelMessage
    {
        public Account? Sender { get; set; }
    }
}
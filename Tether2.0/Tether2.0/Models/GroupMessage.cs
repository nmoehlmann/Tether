namespace Tether2._0.Models
{
    public class GroupMessage
    {
        public int Id { get; set; }
        public int SenderId { get; set; }
        public int GroupChatId { get; set; }
        public string Content { get; set; }
        public string? EmbedUrl { get; set; }
        public string? EmbedType { get; set; }
        public string? EmbedTitle { get; set; }
        public DateTime SentAt { get; set; }
    }

    public class GroupMessageWithSender : GroupMessage
    {
        public Account? Sender { get; set; }
    }
}

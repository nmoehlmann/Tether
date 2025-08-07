namespace Tether2._0.Models
{
    public class UserActivityReport
    {
        public string Title { get; set; } = string.Empty;
        public DateTime GeneratedAt { get; set; }
        public string ServerName { get; set; } = string.Empty;
        public int ServerId { get; set; }
        public int TotalUsers { get; set; }
        public List<UserActivityRow> Data { get; set; } = new List<UserActivityRow>();
    }

    public class UserActivityRow
    {
        public string Username { get; set; } = string.Empty;
        public int MessagesSent { get; set; }
        public DateTime JoinDate { get; set; }
    }
}

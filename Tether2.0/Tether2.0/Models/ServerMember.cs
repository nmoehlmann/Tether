namespace Tether2._0.Models
{
    public class ServerMember
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int ServerId { get; set; }
        public bool IsAdmin { get; set; }
        public bool IsModerator { get; set; }
        public DateTime JoinDate { get; set; }
    }
}
namespace Tether2._0.Models
{
    public class DirectMessageThread
    {
        public int Id { get; set; }
        public int UserOneId { get; set; }
        public int UserTwoId { get; set; }
    }

    public class DirectMessageThreadWithParticipant : DirectMessageThread
    {
        public Account? OtherParticipant { get; set; }
    }
}

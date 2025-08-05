namespace Tether2._0.Models
{
    public class FriendRequest
    {
        public int Id { get; set; }
        public int Sender_id { get; set; }
        public int Receiver_id { get; set; }
        public string? Status { get; set; }
    }

    public class FriendRequestWithSender : FriendRequest
    {
        public Account? Sender { get; set; }
    }

    public class FriendRequestWithReceiver : FriendRequest
    {
        public Account? Receiver { get; set; }
    }
}
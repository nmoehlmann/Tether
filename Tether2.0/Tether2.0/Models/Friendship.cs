namespace Tether2._0.Models
{
    public class Friendship
    {
        public int Id { get; set; }
        public int User_one_id { get; set; }
        public int User_two_id { get; set; }
    }

    public class FriendshipWithFriend : Friendship
    {
        public Account? Friend { get; set; }
    }
}
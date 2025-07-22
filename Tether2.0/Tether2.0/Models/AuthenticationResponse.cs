namespace Tether2._0.Models
{
    public class AuthenticationResponse
    {
        public Account Account { get; set; } = new Account();
        public string Token { get; set; } = string.Empty;
        public DateTime ExpiresAt { get; set; }
    }
}
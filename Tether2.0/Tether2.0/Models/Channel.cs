namespace Tether2._0.Models
{
    public class Channel
    {
        public int Id { get; set; }
        public int Server_id { get; set; }
        public string Name { get; set; } = string.Empty;
        public bool IsPrivate { get; set; }
        public string Type { get; set; } = "text"; // Default to text, can be "text" or "voice"
    }

    // Note: Voice channel state and user models are now managed by the WebRTC server
}

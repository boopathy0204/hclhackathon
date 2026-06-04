using System.Text.Json.Serialization;

namespace HotelBookingAPI.Models
{
    public class RoomAmenity
    {
        public int AmenityId { get; set; }
        public int RoomId { get; set; }
        public string AmenityName { get; set; } = string.Empty;

        // Navigation properties
        [JsonIgnore]
        public Room? Room { get; set; }
    }
}

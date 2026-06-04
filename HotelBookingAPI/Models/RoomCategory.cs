using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace HotelBookingAPI.Models
{
    public class RoomCategory
    {
        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty; // e.g. "Standard", "Deluxe", "Suite"
        public string Description { get; set; } = string.Empty;

        // Navigation properties
        [JsonIgnore]
        public ICollection<Room> Rooms { get; set; } = new List<Room>();
    }
}

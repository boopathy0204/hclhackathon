using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace HotelBookingAPI.Models
{
    public class Room
    {
        public int RoomId { get; set; }
        public int HotelId { get; set; }
        public int CategoryId { get; set; }
        public string RoomNumber { get; set; } = string.Empty;
        public decimal PricePerNight { get; set; }
        public int MaxGuests { get; set; }
        public bool IsAvailable { get; set; } = true;

        // Navigation properties
        [JsonIgnore]
        public Hotel? Hotel { get; set; }

        public RoomCategory? Category { get; set; }

        public ICollection<RoomAmenity> RoomAmenities { get; set; } = new List<RoomAmenity>();

        [JsonIgnore]
        public ICollection<Booking> Bookings { get; set; } = new List<Booking>();
    }
}

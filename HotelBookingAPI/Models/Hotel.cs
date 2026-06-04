using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace HotelBookingAPI.Models
{
    public class Hotel
    {
        public int HotelId { get; set; }
        public int OwnerId { get; set; }
        public string HotelName { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public string City { get; set; } = string.Empty;
        public string State { get; set; } = string.Empty;
        public string Pincode { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation properties
        [JsonIgnore]
        public User? Owner { get; set; }

        public ICollection<Room> Rooms { get; set; } = new List<Room>();
    }
}

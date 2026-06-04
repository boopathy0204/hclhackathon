using System;

namespace HotelBookingAPI.Models
{
    public class Booking
    {
        public int BookingId { get; set; }
        public int UserId { get; set; }
        public int RoomId { get; set; }
        public DateTime CheckInDate { get; set; }
        public DateTime CheckOutDate { get; set; }
        public decimal TotalAmount { get; set; }
        public DateTime BookingDate { get; set; } = DateTime.UtcNow;
        public string Status { get; set; } = "Pending"; // "Pending", "Confirmed", "Cancelled", "Completed"

        // Navigation properties
        public User? User { get; set; }
        public Room? Room { get; set; }
    }
}

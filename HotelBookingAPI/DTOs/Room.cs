using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HotelBookingAPI.DTOs
{
    public class RoomCreateDto
    {
        [Required]
        public int CategoryId { get; set; }

        [Required]
        [StringLength(50)]
        public string RoomNumber { get; set; } = string.Empty;

        [Required]
        [Range(0, 1000000)]
        public decimal PricePerNight { get; set; }

        [Required]
        [Range(1, 100)]
        public int MaxGuests { get; set; }

        public bool IsAvailable { get; set; } = true;

        public List<string> Amenities { get; set; } = new List<string>();
    }

    public class BookingDateDto
    {
        public System.DateTime CheckInDate { get; set; }
        public System.DateTime CheckOutDate { get; set; }
    }

    public class RoomDto
    {
        public int RoomId { get; set; }
        public int HotelId { get; set; }
        public string HotelName { get; set; } = string.Empty;
        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public string RoomNumber { get; set; } = string.Empty;
        public decimal PricePerNight { get; set; }
        public int MaxGuests { get; set; }
        public bool IsAvailable { get; set; }
        public List<RoomAmenityDto> RoomAmenities { get; set; } = new List<RoomAmenityDto>();
        public List<BookingDateDto> BookedIntervals { get; set; } = new List<BookingDateDto>();
    }

    public class RoomCategoryDto
    {
        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
    }

    public class RoomAmenityDto
    {
        public int AmenityId { get; set; }
        public int RoomId { get; set; }
        public string AmenityName { get; set; } = string.Empty;
    }
}

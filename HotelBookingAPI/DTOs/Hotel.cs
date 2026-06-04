using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HotelBookingAPI.DTOs
{
    public class HotelCreateDto
    {
        [Required]
        [StringLength(150)]
        public string HotelName { get; set; } = string.Empty;

        [Required]
        [StringLength(255)]
        public string Address { get; set; } = string.Empty;

        [Required]
        [StringLength(100)]
        public string City { get; set; } = string.Empty;

        [Required]
        [StringLength(100)]
        public string State { get; set; } = string.Empty;

        [Required]
        [StringLength(20)]
        public string Pincode { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;
    }

    public class HotelDto
    {
        public int HotelId { get; set; }
        public int OwnerId { get; set; }
        public string HotelName { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public string City { get; set; } = string.Empty;
        public string State { get; set; } = string.Empty;
        public string Pincode { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }

        public List<RoomDto> Rooms { get; set; } = new List<RoomDto>();
    }
}

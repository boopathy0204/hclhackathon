using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using HotelBookingAPI.Data;
using HotelBookingAPI.Models;
using HotelBookingAPI.DTOs;

namespace HotelBookingAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "HotelOwner")]
    public class OwnerController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public OwnerController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/owner/hotels
        [HttpGet("hotels")]
        public async Task<ActionResult<IEnumerable<HotelDto>>> GetOwnerHotels()
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId))
            {
                return Unauthorized(new { message = "Invalid user credentials." });
            }

            var hotels = await _context.Hotels
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.Category)
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.RoomAmenities)
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.Bookings)
                .Where(h => h.OwnerId == userId)
                .ToListAsync();

            var dtos = hotels.Select(h => new HotelDto
            {
                HotelId = h.HotelId,
                OwnerId = h.OwnerId,
                HotelName = h.HotelName,
                Address = h.Address,
                City = h.City,
                State = h.State,
                Pincode = h.Pincode,
                Description = h.Description,
                CreatedAt = h.CreatedAt,
                Rooms = h.Rooms.Select(r => new RoomDto
                {
                    RoomId = r.RoomId,
                    HotelId = r.HotelId,
                    HotelName = h.HotelName,
                    CategoryId = r.CategoryId,
                    CategoryName = r.Category?.CategoryName ?? "Unknown",
                    RoomNumber = r.RoomNumber,
                    PricePerNight = r.PricePerNight,
                    MaxGuests = r.MaxGuests,
                    IsAvailable = r.IsAvailable,
                    RoomAmenities = r.RoomAmenities.Select(a => new RoomAmenityDto
                    {
                        AmenityId = a.AmenityId,
                        RoomId = a.RoomId,
                        AmenityName = a.AmenityName
                    }).ToList(),
                    BookedIntervals = r.Bookings
                        .Where(b => b.Status != "Cancelled")
                        .Select(b => new BookingDateDto
                        {
                            CheckInDate = b.CheckInDate,
                            CheckOutDate = b.CheckOutDate
                        }).ToList()
                }).ToList()
            }).ToList();

            return Ok(dtos);
        }

        // GET: api/owner/bookings
        [HttpGet("bookings")]
        public async Task<ActionResult<IEnumerable<BookingDto>>> GetOwnerBookings()
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId))
            {
                return Unauthorized(new { message = "Invalid user credentials." });
            }

            var bookings = await _context.Bookings
                .Include(b => b.User)
                .Include(b => b.Room)
                    .ThenInclude(r => r.Category)
                .Include(b => b.Room)
                    .ThenInclude(r => r.Hotel)
                .Where(b => b.Room.Hotel.OwnerId == userId)
                .OrderByDescending(b => b.BookingDate)
                .ToListAsync();

            var dtos = bookings.Select(b => new BookingDto
            {
                BookingId = b.BookingId,
                UserId = b.UserId,
                UserName = b.User?.Name ?? "Unknown User",
                RoomId = b.RoomId,
                RoomNumber = b.Room?.RoomNumber ?? "N/A",
                CategoryName = b.Room?.Category?.CategoryName ?? "Unknown",
                PricePerNight = b.Room?.PricePerNight ?? 0,
                HotelId = b.Room?.HotelId ?? 0,
                HotelName = b.Room?.Hotel?.HotelName ?? "Unknown Hotel",
                CheckInDate = b.CheckInDate,
                CheckOutDate = b.CheckOutDate,
                TotalAmount = b.TotalAmount,
                BookingDate = b.BookingDate,
                Status = b.Status
            }).ToList();

            return Ok(dtos);
        }
    }
}

using System;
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
    public class HotelsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public HotelsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/hotels
        [HttpGet]
        public async Task<ActionResult<IEnumerable<HotelDto>>> GetHotels()
        {
            var hotels = await _context.Hotels
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.Category)
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.RoomAmenities)
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.Bookings)
                .ToListAsync();

            var hotelDtos = hotels.Select(MapToHotelDto).ToList();
            return Ok(hotelDtos);
        }

        // GET: api/hotels/5
        [HttpGet("{id}")]
        public async Task<ActionResult<HotelDto>> GetHotel(int id)
        {
            var hotel = await _context.Hotels
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.Category)
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.RoomAmenities)
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.Bookings)
                .FirstOrDefaultAsync(h => h.HotelId == id);

            if (hotel == null)
                return NotFound(new { message = "Hotel not found." });

            return Ok(MapToHotelDto(hotel));
        }

        // GET: api/hotels/search?city=Chennai
        // Support searching by city OR state
        [HttpGet("search")]
        public async Task<ActionResult<IEnumerable<HotelDto>>> SearchHotels([FromQuery] string? city, [FromQuery] string? state)
        {
            var query = _context.Hotels
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.Category)
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.RoomAmenities)
                .Include(h => h.Rooms)
                    .ThenInclude(r => r.Bookings)
                .AsQueryable();

            if (!string.IsNullOrEmpty(city))
            {
                query = query.Where(h => h.City.ToLower().Contains(city.ToLower()));
            }

            if (!string.IsNullOrEmpty(state))
            {
                query = query.Where(h => h.State.ToLower().Contains(state.ToLower()));
            }

            var hotels = await query.ToListAsync();
            var hotelDtos = hotels.Select(MapToHotelDto).ToList();
            return Ok(hotelDtos);
        }

        // POST: api/hotels (HotelOwner only)
        [HttpPost]
        [Authorize(Roles = "HotelOwner")]
        public async Task<ActionResult<HotelDto>> CreateHotel([FromBody] HotelCreateDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId))
            {
                return Unauthorized(new { message = "Invalid user identification." });
            }

            var hotel = new Hotel
            {
                OwnerId = userId,
                HotelName = dto.HotelName,
                Address = dto.Address,
                City = dto.City,
                State = dto.State,
                Pincode = dto.Pincode,
                Description = dto.Description,
                CreatedAt = DateTime.UtcNow
            };

            _context.Hotels.Add(hotel);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetHotel), new { id = hotel.HotelId }, MapToHotelDto(hotel));
        }

        // PUT: api/hotels/5 (HotelOwner only and must be owner of the hotel)
        [HttpPut("{id}")]
        [Authorize(Roles = "HotelOwner")]
        public async Task<IActionResult> UpdateHotel(int id, [FromBody] HotelCreateDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var hotel = await _context.Hotels.FindAsync(id);
            if (hotel == null)
                return NotFound(new { message = "Hotel not found." });

            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId) || hotel.OwnerId != userId)
            {
                return Forbid();
            }

            hotel.HotelName = dto.HotelName;
            hotel.Address = dto.Address;
            hotel.City = dto.City;
            hotel.State = dto.State;
            hotel.Pincode = dto.Pincode;
            hotel.Description = dto.Description;

            _context.Entry(hotel).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // DELETE: api/hotels/5 (HotelOwner only and must be owner of the hotel)
        [HttpDelete("{id}")]
        [Authorize(Roles = "HotelOwner")]
        public async Task<IActionResult> DeleteHotel(int id)
        {
            var hotel = await _context.Hotels.FindAsync(id);
            if (hotel == null)
                return NotFound(new { message = "Hotel not found." });

            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId) || hotel.OwnerId != userId)
            {
                return Forbid();
            }

            _context.Hotels.Remove(hotel);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private static HotelDto MapToHotelDto(Hotel hotel)
        {
            return new HotelDto
            {
                HotelId = hotel.HotelId,
                OwnerId = hotel.OwnerId,
                HotelName = hotel.HotelName,
                Address = hotel.Address,
                City = hotel.City,
                State = hotel.State,
                Pincode = hotel.Pincode,
                Description = hotel.Description,
                CreatedAt = hotel.CreatedAt,
                Rooms = hotel.Rooms.Select(r => new RoomDto
                {
                    RoomId = r.RoomId,
                    HotelId = r.HotelId,
                    HotelName = hotel.HotelName,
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
            };
        }
    }
}

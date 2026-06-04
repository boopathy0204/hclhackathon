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
    public class RoomsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public RoomsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/rooms
        [HttpGet]
        public async Task<ActionResult<IEnumerable<RoomDto>>> GetRooms()
        {
            var rooms = await _context.Rooms
                .Include(r => r.Hotel)
                .Include(r => r.Category)
                .Include(r => r.RoomAmenities)
                .ToListAsync();

            return Ok(rooms.Select(MapToRoomDto).ToList());
        }

        // GET: api/rooms/5
        [HttpGet("{id}")]
        public async Task<ActionResult<RoomDto>> GetRoom(int id)
        {
            var room = await _context.Rooms
                .Include(r => r.Hotel)
                .Include(r => r.Category)
                .Include(r => r.RoomAmenities)
                .FirstOrDefaultAsync(r => r.RoomId == id);

            if (room == null)
                return NotFound(new { message = "Room not found." });

            return Ok(MapToRoomDto(room));
        }

        // GET: api/rooms/by-hotel/5
        [HttpGet("by-hotel/{hotelId}")]
        public async Task<ActionResult<IEnumerable<RoomDto>>> GetRoomsByHotel(int hotelId)
        {
            var rooms = await _context.Rooms
                .Include(r => r.Hotel)
                .Include(r => r.Category)
                .Include(r => r.RoomAmenities)
                .Where(r => r.HotelId == hotelId)
                .ToListAsync();

            return Ok(rooms.Select(MapToRoomDto).ToList());
        }

        // GET: api/rooms/categories
        [HttpGet("categories")]
        public async Task<ActionResult<IEnumerable<RoomCategoryDto>>> GetCategories()
        {
            var categories = await _context.RoomCategories.ToListAsync();
            var dtos = categories.Select(c => new RoomCategoryDto
            {
                CategoryId = c.CategoryId,
                CategoryName = c.CategoryName,
                Description = c.Description
            }).ToList();

            return Ok(dtos);
        }

        // POST: api/rooms (HotelOwner only)
        [HttpPost]
        [Authorize(Roles = "HotelOwner")]
        public async Task<ActionResult<RoomDto>> CreateRoom([FromQuery] int hotelId, [FromBody] RoomCreateDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var hotel = await _context.Hotels.FindAsync(hotelId);
            if (hotel == null)
                return NotFound(new { message = "Hotel not found." });

            // Validate that current owner owns this hotel
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId) || hotel.OwnerId != userId)
            {
                return Forbid();
            }

            // Validate category
            var categoryExists = await _context.RoomCategories.AnyAsync(c => c.CategoryId == dto.CategoryId);
            if (!categoryExists)
                return BadRequest(new { message = "Invalid room category ID." });

            var room = new Room
            {
                HotelId = hotelId,
                CategoryId = dto.CategoryId,
                RoomNumber = dto.RoomNumber,
                PricePerNight = dto.PricePerNight,
                MaxGuests = dto.MaxGuests,
                IsAvailable = dto.IsAvailable
            };

            _context.Rooms.Add(room);
            await _context.SaveChangesAsync(); // Saves room to get RoomId

            // Add amenities
            if (dto.Amenities != null && dto.Amenities.Count > 0)
            {
                var amenities = dto.Amenities
                    .Where(a => !string.IsNullOrWhiteSpace(a))
                    .Select(name => new RoomAmenity
                    {
                        RoomId = room.RoomId,
                        AmenityName = name.Trim()
                    }).ToList();

                _context.RoomAmenities.AddRange(amenities);
                await _context.SaveChangesAsync();
            }

            // Fetch fully populated room to return
            var createdRoom = await _context.Rooms
                .Include(r => r.Hotel)
                .Include(r => r.Category)
                .Include(r => r.RoomAmenities)
                .FirstAsync(r => r.RoomId == room.RoomId);

            return CreatedAtAction(nameof(GetRoom), new { id = room.RoomId }, MapToRoomDto(createdRoom));
        }

        // PUT: api/rooms/5 (HotelOwner only)
        [HttpPut("{id}")]
        [Authorize(Roles = "HotelOwner")]
        public async Task<IActionResult> UpdateRoom(int id, [FromBody] RoomCreateDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var room = await _context.Rooms
                .Include(r => r.Hotel)
                .FirstOrDefaultAsync(r => r.RoomId == id);

            if (room == null)
                return NotFound(new { message = "Room not found." });

            // Validate owner
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId) || room.Hotel?.OwnerId != userId)
            {
                return Forbid();
            }

            // Validate category
            var categoryExists = await _context.RoomCategories.AnyAsync(c => c.CategoryId == dto.CategoryId);
            if (!categoryExists)
                return BadRequest(new { message = "Invalid room category ID." });

            room.CategoryId = dto.CategoryId;
            room.RoomNumber = dto.RoomNumber;
            room.PricePerNight = dto.PricePerNight;
            room.MaxGuests = dto.MaxGuests;
            room.IsAvailable = dto.IsAvailable;

            _context.Entry(room).State = EntityState.Modified;

            // Update Amenities (clear existing, add new)
            var existingAmenities = _context.RoomAmenities.Where(ra => ra.RoomId == id);
            _context.RoomAmenities.RemoveRange(existingAmenities);

            if (dto.Amenities != null && dto.Amenities.Count > 0)
            {
                var newAmenities = dto.Amenities
                    .Where(a => !string.IsNullOrWhiteSpace(a))
                    .Select(name => new RoomAmenity
                    {
                        RoomId = id,
                        AmenityName = name.Trim()
                    }).ToList();

                _context.RoomAmenities.AddRange(newAmenities);
            }

            await _context.SaveChangesAsync();
            return NoContent();
        }

        // DELETE: api/rooms/5 (HotelOwner only)
        [HttpDelete("{id}")]
        [Authorize(Roles = "HotelOwner")]
        public async Task<IActionResult> DeleteRoom(int id)
        {
            var room = await _context.Rooms
                .Include(r => r.Hotel)
                .FirstOrDefaultAsync(r => r.RoomId == id);

            if (room == null)
                return NotFound(new { message = "Room not found." });

            // Validate owner
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId) || room.Hotel?.OwnerId != userId)
            {
                return Forbid();
            }

            _context.Rooms.Remove(room);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private static RoomDto MapToRoomDto(Room room)
        {
            return new RoomDto
            {
                RoomId = room.RoomId,
                HotelId = room.HotelId,
                HotelName = room.Hotel?.HotelName ?? "Unknown Hotel",
                CategoryId = room.CategoryId,
                CategoryName = room.Category?.CategoryName ?? "Unknown",
                RoomNumber = room.RoomNumber,
                PricePerNight = room.PricePerNight,
                MaxGuests = room.MaxGuests,
                IsAvailable = room.IsAvailable,
                RoomAmenities = room.RoomAmenities.Select(a => new RoomAmenityDto
                {
                    AmenityId = a.AmenityId,
                    RoomId = a.RoomId,
                    AmenityName = a.AmenityName
                }).ToList()
            };
        }
    }
}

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
using HotelBookingAPI.Services;

namespace HotelBookingAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class BookingsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly BookingService _bookingService;

        public BookingsController(ApplicationDbContext context, BookingService bookingService)
        {
            _context = context;
            _bookingService = bookingService;
        }

        // POST: api/bookings
        [HttpPost]
        public async Task<ActionResult<BookingDto>> CreateBooking([FromBody] BookingCreateDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId))
            {
                return Unauthorized(new { message = "Invalid user credentials." });
            }

            try
            {
                var booking = await _bookingService.CreateBookingAsync(userId, dto.RoomId, dto.CheckInDate, dto.CheckOutDate);
                if (booking == null)
                {
                    return BadRequest(new { message = "The room is not available for the selected dates, or is inactive." });
                }

                // Fetch full details
                var dbBooking = await _context.Bookings
                    .Include(b => b.User)
                    .Include(b => b.Room)
                        .ThenInclude(r => r.Category)
                    .Include(b => b.Room)
                        .ThenInclude(r => r.Hotel)
                    .FirstAsync(b => b.BookingId == booking.BookingId);

                return CreatedAtAction(nameof(GetBookingHistory), null, MapToBookingDto(dbBooking));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // GET: api/bookings/history
        [HttpGet("history")]
        public async Task<ActionResult<IEnumerable<BookingDto>>> GetBookingHistory()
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
                .Where(b => b.UserId == userId)
                .OrderByDescending(b => b.BookingDate)
                .ToListAsync();

            var dtos = bookings.Select(MapToBookingDto).ToList();
            return Ok(dtos);
        }

        // POST: api/bookings/rebook/5
        [HttpPost("rebook/{bookingId}")]
        public async Task<ActionResult<BookingDto>> Rebook(int bookingId, [FromBody] RebookRequestDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId))
            {
                return Unauthorized(new { message = "Invalid user credentials." });
            }

            // Find the original booking
            var originalBooking = await _context.Bookings.FindAsync(bookingId);
            if (originalBooking == null)
            {
                return NotFound(new { message = "Original booking records not found." });
            }

            // Ensure this booking belongs to the current user
            if (originalBooking.UserId != userId)
            {
                return Forbid();
            }

            try
            {
                var newBooking = await _bookingService.CreateBookingAsync(userId, originalBooking.RoomId, dto.CheckInDate, dto.CheckOutDate);
                if (newBooking == null)
                {
                    return BadRequest(new { message = "The room is not available for the newly requested dates." });
                }

                // Fetch details of the newly created booking
                var dbBooking = await _context.Bookings
                    .Include(b => b.User)
                    .Include(b => b.Room)
                        .ThenInclude(r => r.Category)
                    .Include(b => b.Room)
                        .ThenInclude(r => r.Hotel)
                    .FirstAsync(b => b.BookingId == newBooking.BookingId);

                return Ok(MapToBookingDto(dbBooking));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // POST: api/bookings/cancel/5
        [HttpPost("cancel/{bookingId}")]
        public async Task<IActionResult> CancelBooking(int bookingId)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId))
            {
                return Unauthorized(new { message = "Invalid user credentials." });
            }

            var booking = await _context.Bookings
                .Include(b => b.Room)
                .FirstOrDefaultAsync(b => b.BookingId == bookingId);

            if (booking == null)
            {
                return NotFound(new { message = "Booking not found." });
            }

            if (booking.UserId != userId)
            {
                return Forbid();
            }

            if (booking.Status == "Cancelled")
            {
                return BadRequest(new { message = "Booking is already cancelled." });
            }

            booking.Status = "Cancelled";
            
            if (booking.Room != null)
            {
                booking.Room.IsAvailable = true;
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Booking cancelled successfully." });
        }

        private static BookingDto MapToBookingDto(Booking booking)
        {
            return new BookingDto
            {
                BookingId = booking.BookingId,
                UserId = booking.UserId,
                UserName = booking.User?.Name ?? "Unknown User",
                RoomId = booking.RoomId,
                RoomNumber = booking.Room?.RoomNumber ?? "N/A",
                CategoryName = booking.Room?.Category?.CategoryName ?? "Unknown",
                PricePerNight = booking.Room?.PricePerNight ?? 0,
                HotelId = booking.Room?.HotelId ?? 0,
                HotelName = booking.Room?.Hotel?.HotelName ?? "Unknown Hotel",
                CheckInDate = booking.CheckInDate,
                CheckOutDate = booking.CheckOutDate,
                TotalAmount = booking.TotalAmount,
                BookingDate = booking.BookingDate,
                Status = booking.Status
            };
        }
    }
}

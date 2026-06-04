using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using HotelBookingAPI.Data;
using HotelBookingAPI.Models;

namespace HotelBookingAPI.Services
{
    public class BookingService
    {
        private readonly ApplicationDbContext _context;

        public BookingService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<bool> IsRoomAvailableAsync(int roomId, DateTime checkIn, DateTime checkOut)
        {
            if (checkIn.Date >= checkOut.Date)
                return false;

            // 1. Check if the room exists and is marked as available in general
            var room = await _context.Rooms.FindAsync(roomId);
            if (room == null || !room.IsAvailable)
                return false;

            // 2. Check for overlapping bookings (status must not be Cancelled)
            var hasOverlap = await _context.Bookings
                .AnyAsync(b => b.RoomId == roomId &&
                               b.Status != "Cancelled" &&
                               checkIn.Date < b.CheckOutDate.Date &&
                               b.CheckInDate.Date < checkOut.Date);

            return !hasOverlap;
        }

        public async Task<Booking?> CreateBookingAsync(int userId, int roomId, DateTime checkIn, DateTime checkOut)
        {
            // Validate dates
            if (checkIn.Date < DateTime.UtcNow.Date)
                throw new ArgumentException("Check-in date cannot be in the past.");

            if (checkIn.Date >= checkOut.Date)
                throw new ArgumentException("Check-out date must be after check-in date.");

            // Check availability
            var isAvailable = await IsRoomAvailableAsync(roomId, checkIn, checkOut);
            if (!isAvailable)
                return null;

            var room = await _context.Rooms.FindAsync(roomId);
            if (room == null)
                return null;

            // Calculate total amount
            int nights = (checkOut.Date - checkIn.Date).Days;
            decimal totalAmount = nights * room.PricePerNight;

            var booking = new Booking
                {
                UserId = userId,
                RoomId = roomId,
                CheckInDate = checkIn.Date,
                CheckOutDate = checkOut.Date,
                TotalAmount = totalAmount,
                BookingDate = DateTime.UtcNow,
                Status = "Confirmed" // Auto-confirm for simplicity in this project
            };

            // The room remains globally active (IsAvailable = true) so it can be booked for other, non-overlapping dates.
            // Availability for specific dates is validated dynamically via date overlap checks.

            _context.Bookings.Add(booking);
            await _context.SaveChangesAsync();

            return booking;
        }
    }
}

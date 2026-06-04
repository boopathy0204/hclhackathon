using Microsoft.EntityFrameworkCore;
using HotelBookingAPI.Models;

namespace HotelBookingAPI.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<Hotel> Hotels { get; set; }
        public DbSet<RoomCategory> RoomCategories { get; set; }
        public DbSet<Room> Rooms { get; set; }
        public DbSet<RoomAmenity> RoomAmenities { get; set; }
        public DbSet<Booking> Bookings { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Users configuration
            modelBuilder.Entity<User>(entity =>
            {
                entity.ToTable("Users");
                entity.HasKey(u => u.UserId);
                entity.HasIndex(u => u.Email).IsUnique();
                entity.Property(u => u.Name).IsRequired().HasMaxLength(100);
                entity.Property(u => u.Email).IsRequired().HasMaxLength(150);
                entity.Property(u => u.PasswordHash).IsRequired().HasMaxLength(255);
                entity.Property(u => u.Role).IsRequired().HasMaxLength(50);
            });

            // Hotels configuration
            modelBuilder.Entity<Hotel>(entity =>
            {
                entity.ToTable("Hotels");
                entity.HasKey(h => h.HotelId);
                entity.Property(h => h.HotelName).IsRequired().HasMaxLength(150);
                entity.Property(h => h.Address).IsRequired().HasMaxLength(255);
                entity.Property(h => h.City).IsRequired().HasMaxLength(100);
                entity.Property(h => h.State).IsRequired().HasMaxLength(100);
                entity.Property(h => h.Pincode).IsRequired().HasMaxLength(20);

                entity.HasOne(h => h.Owner)
                    .WithMany(u => u.Hotels)
                    .HasForeignKey(h => h.OwnerId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // RoomCategories configuration
            modelBuilder.Entity<RoomCategory>(entity =>
            {
                entity.ToTable("RoomCategories");
                entity.HasKey(c => c.CategoryId);
                entity.HasIndex(c => c.CategoryName).IsUnique();
                entity.Property(c => c.CategoryName).IsRequired().HasMaxLength(100);
                entity.Property(c => c.Description).HasMaxLength(255);

                // Seed data
                entity.HasData(
                    new RoomCategory { CategoryId = 1, CategoryName = "Standard", Description = "Cozy and cost-effective room with basic amenities." },
                    new RoomCategory { CategoryId = 2, CategoryName = "Deluxe", Description = "Spacious room with modern furnishing and enhanced comfort." },
                    new RoomCategory { CategoryId = 3, CategoryName = "Suite", Description = "Luxury apartment style layout with premium amenities and views." }
                );
            });

            // Rooms configuration
            modelBuilder.Entity<Room>(entity =>
            {
                entity.ToTable("Rooms");
                entity.HasKey(r => r.RoomId);
                entity.Property(r => r.RoomNumber).IsRequired().HasMaxLength(50);
                entity.Property(r => r.PricePerNight).HasPrecision(10, 2);

                entity.HasOne(r => r.Hotel)
                    .WithMany(h => h.Rooms)
                    .HasForeignKey(r => r.HotelId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(r => r.Category)
                    .WithMany(c => c.Rooms)
                    .HasForeignKey(r => r.CategoryId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // RoomAmenities configuration
            modelBuilder.Entity<RoomAmenity>(entity =>
            {
                entity.ToTable("RoomAmenities");
                entity.HasKey(ra => ra.AmenityId);
                entity.Property(ra => ra.AmenityName).IsRequired().HasMaxLength(100);

                entity.HasOne(ra => ra.Room)
                    .WithMany(r => r.RoomAmenities)
                    .HasForeignKey(ra => ra.RoomId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // Bookings configuration
            modelBuilder.Entity<Booking>(entity =>
            {
                entity.ToTable("Bookings");
                entity.HasKey(b => b.BookingId);
                entity.Property(b => b.Status).IsRequired().HasMaxLength(50);
                entity.Property(b => b.TotalAmount).HasPrecision(10, 2);

                entity.HasOne(b => b.User)
                    .WithMany(u => u.Bookings)
                    .HasForeignKey(b => b.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(b => b.Room)
                    .WithMany(r => r.Bookings)
                    .HasForeignKey(b => b.RoomId)
                    .OnDelete(DeleteBehavior.Cascade);
            });
        }
    }
}

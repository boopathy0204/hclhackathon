-- MySQL Database Schema for Hotel Booking System

CREATE DATABASE IF NOT EXISTS hotel_booking_db;
USE hotel_booking_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS Users (
    UserId INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(100) NOT NULL,
    Email VARCHAR(150) NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,
    Role VARCHAR(50) NOT NULL,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Hotels Table
CREATE TABLE IF NOT EXISTS Hotels (
    HotelId INT AUTO_INCREMENT PRIMARY KEY,
    OwnerId INT NOT NULL,
    HotelName VARCHAR(150) NOT NULL,
    Address VARCHAR(255) NOT NULL,
    City VARCHAR(100) NOT NULL,
    State VARCHAR(100) NOT NULL,
    Pincode VARCHAR(20) NOT NULL,
    Description TEXT,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_Hotels_Users FOREIGN KEY (OwnerId) REFERENCES Users(UserId) ON DELETE CASCADE
);

-- 3. Room Categories Table
CREATE TABLE IF NOT EXISTS RoomCategories (
    CategoryId INT AUTO_INCREMENT PRIMARY KEY,
    CategoryName VARCHAR(100) NOT NULL UNIQUE,
    Description VARCHAR(255)
);

-- Seed Room Categories
INSERT INTO RoomCategories (CategoryId, CategoryName, Description) VALUES
(1, 'Standard', 'Cozy and cost-effective room with basic amenities.'),
(2, 'Deluxe', 'Spacious room with modern furnishing and enhanced comfort.'),
(3, 'Suite', 'Luxury apartment style layout with premium amenities and views.')
ON DUPLICATE KEY UPDATE CategoryName=VALUES(CategoryName);

-- 4. Rooms Table (References Hotels and RoomCategories)
CREATE TABLE IF NOT EXISTS Rooms (
    RoomId INT AUTO_INCREMENT PRIMARY KEY,
    HotelId INT NOT NULL,
    CategoryId INT NOT NULL,
    RoomNumber VARCHAR(50) NOT NULL,
    PricePerNight DECIMAL(10, 2) NOT NULL,
    MaxGuests INT NOT NULL,
    IsAvailable BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT FK_Rooms_Hotels FOREIGN KEY (HotelId) REFERENCES Hotels(HotelId) ON DELETE CASCADE,
    CONSTRAINT FK_Rooms_RoomCategories FOREIGN KEY (CategoryId) REFERENCES RoomCategories(CategoryId) ON DELETE RESTRICT
);

-- 5. Room Amenities Table (References Rooms)
CREATE TABLE IF NOT EXISTS RoomAmenities (
    AmenityId INT AUTO_INCREMENT PRIMARY KEY,
    RoomId INT NOT NULL,
    AmenityName VARCHAR(100) NOT NULL,
    CONSTRAINT FK_RoomAmenities_Rooms FOREIGN KEY (RoomId) REFERENCES Rooms(RoomId) ON DELETE CASCADE
);

-- 6. Bookings Table (References Users and Rooms)
CREATE TABLE IF NOT EXISTS Bookings (
    BookingId INT AUTO_INCREMENT PRIMARY KEY,
    UserId INT NOT NULL,
    RoomId INT NOT NULL,
    CheckInDate DATETIME NOT NULL,
    CheckOutDate DATETIME NOT NULL,
    TotalAmount DECIMAL(10, 2) NOT NULL,
    BookingDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    Status VARCHAR(50) NOT NULL DEFAULT 'Pending',
    CONSTRAINT FK_Bookings_Users FOREIGN KEY (UserId) REFERENCES Users(UserId) ON DELETE CASCADE,
    CONSTRAINT FK_Bookings_Rooms FOREIGN KEY (RoomId) REFERENCES Rooms(RoomId) ON DELETE CASCADE
);

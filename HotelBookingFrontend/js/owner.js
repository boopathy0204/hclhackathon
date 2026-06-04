// Owner Portal Service for Hotel Booking Frontend

// Load hotels owned by the current logged-in user
async function loadOwnerHotels() {
    const listContainer = document.getElementById('owner-hotels-list');
    if (!listContainer) return;

    listContainer.innerHTML = '<p class="text-center">Loading your hotels...</p>';

    try {
        const response = await fetch(`${API_BASE_URL}/owner/hotels`, {
            method: 'GET',
            headers: getAuthHeaders()
        });

        if (!response.ok) {
            listContainer.innerHTML = '<p class="text-center" style="color: var(--danger);">Failed to load hotels.</p>';
            return;
        }

        const hotels = await response.json();
        renderOwnerHotels(hotels, listContainer);
    } catch (err) {
        console.error(err);
        listContainer.innerHTML = '<p class="text-center" style="color: var(--danger);">Network error occurred.</p>';
    }
}

// Render owner hotels
function renderOwnerHotels(hotels, container) {
    if (!hotels || hotels.length === 0) {
        container.innerHTML = `
            <div class="text-center" style="padding: 2rem;">
                <p>You have not registered any hotels yet.</p>
                <a href="/owner/add-hotel.html" class="btn btn-primary" style="margin-top: 1rem;">Add Your First Hotel</a>
            </div>
        `;
        return;
    }

    container.innerHTML = '';
    hotels.forEach(h => {
        const card = document.createElement('div');
        card.className = 'glass-card';
        card.style.marginBottom = '1.5rem';
        
        // Show count of rooms
        const roomCount = h.rooms ? h.rooms.length : 0;
        
        card.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap;">
                <div>
                    <h3 style="margin-bottom: 0.25rem;">${h.hotelName}</h3>
                    <div class="hotel-location">📍 ${h.address}, ${h.city}, ${h.state} - ${h.pincode}</div>
                    <p style="font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 0.5rem;">${h.description || 'No description.'}</p>
                    <p style="font-size: 0.85rem; color: #a78bfa;"><strong>Rooms count:</strong> ${roomCount}</p>
                </div>
                <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
                    <a href="/owner/add-room.html?hotelId=${h.hotelId}" class="btn btn-secondary" style="padding: 0.5rem 1rem; font-size: 0.85rem;">+ Add Room</a>
                    <button onclick="deleteHotelProperty(${h.hotelId})" class="btn btn-danger" style="padding: 0.5rem 1rem; font-size: 0.85rem;">Delete Hotel</button>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

// Handle adding a new hotel property
async function addHotelProperty(event) {
    event.preventDefault();

    const hotelName = document.getElementById('hotel-name').value.trim();
    const address = document.getElementById('hotel-address').value.trim();
    const city = document.getElementById('hotel-city').value.trim();
    const state = document.getElementById('hotel-state').value.trim();
    const pincode = document.getElementById('hotel-pincode').value.trim();
    const description = document.getElementById('hotel-description').value.trim();

    const alertId = 'add-hotel-alert';

    try {
        const response = await fetch(`${API_BASE_URL}/hotels`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ hotelName, address, city, state, pincode, description })
        });

        const data = await response.json();

        if (response.ok) {
            showAlert(alertId, 'Hotel added successfully! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = '/owner/my-hotels.html';
            }, 2000);
        } else {
            showAlert(alertId, data.message || 'Failed to add hotel.', 'error');
        }
    } catch (err) {
        console.error(err);
        showAlert(alertId, 'Network error. Please try again.', 'error');
    }
}

// Delete a hotel property
async function deleteHotelProperty(hotelId) {
    if (!confirm('Are you sure you want to delete this hotel? All associated rooms and bookings will be deleted!')) return;

    try {
        const response = await fetch(`${API_BASE_URL}/hotels/${hotelId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            alert('Hotel deleted successfully.');
            loadOwnerHotels();
        } else {
            alert('Failed to delete hotel.');
        }
    } catch (err) {
        console.error(err);
        alert('Network error.');
    }
}

// Fetch and load categories into dropdown lists
async function loadCategoriesDropdown() {
    const dropdown = document.getElementById('room-category-id');
    if (!dropdown) return;

    try {
        const response = await fetch(`${API_BASE_URL}/rooms/categories`);
        const categories = await response.json();

        dropdown.innerHTML = '<option value="" disabled selected>Select Room Category</option>';
        categories.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.categoryId;
            opt.textContent = `${c.categoryName} - ${c.description}`;
            dropdown.appendChild(opt);
        });
    } catch (err) {
        console.error(err);
    }
}

// Load owner's hotels in the dropdown when adding a room
async function loadOwnerHotelsDropdown() {
    const dropdown = document.getElementById('room-hotel-id');
    if (!dropdown) return;

    // Check query string first for a pre-selected hotel
    const params = new URLSearchParams(window.location.search);
    const preselectedId = params.get('hotelId');

    try {
        const response = await fetch(`${API_BASE_URL}/owner/hotels`, {
            method: 'GET',
            headers: getAuthHeaders()
        });

        const hotels = await response.json();

        dropdown.innerHTML = '<option value="" disabled selected>Select Hotel Property</option>';
        hotels.forEach(h => {
            const opt = document.createElement('option');
            opt.value = h.hotelId;
            opt.textContent = h.hotelName;
            if (preselectedId && parseInt(preselectedId) === h.hotelId) {
                opt.selected = true;
            }
            dropdown.appendChild(opt);
        });
    } catch (err) {
        console.error(err);
    }
}

// Handle adding a new room to a hotel
async function addRoomToHotel(event) {
    event.preventDefault();

    const hotelId = parseInt(document.getElementById('room-hotel-id').value);
    const categoryId = parseInt(document.getElementById('room-category-id').value);
    const roomNumber = document.getElementById('room-number').value.trim();
    const pricePerNight = parseFloat(document.getElementById('room-price').value);
    const maxGuests = parseInt(document.getElementById('room-guests').value);
    const isAvailable = document.getElementById('room-available').checked;

    // Retrieve selected room amenities checkboxes
    const amenityCheckboxes = document.querySelectorAll('input[name="room-amenities"]:checked');
    const amenities = Array.from(amenityCheckboxes).map(cb => cb.value);

    // Support typing custom amenity if they want
    const customAmenity = document.getElementById('room-amenity-custom')?.value.trim();
    if (customAmenity) {
        const list = customAmenity.split(',').map(item => item.trim()).filter(item => item.length > 0);
        amenities.push(...list);
    }

    const alertId = 'add-room-alert';

    try {
        const response = await fetch(`${API_BASE_URL}/rooms?hotelId=${hotelId}`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ categoryId, roomNumber, pricePerNight, maxGuests, isAvailable, amenities })
        });

        const data = await response.json();

        if (response.ok) {
            showAlert(alertId, 'Room added successfully! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = '/owner/my-hotels.html';
            }, 2000);
        } else {
            showAlert(alertId, data.message || 'Failed to add room.', 'error');
        }
    } catch (err) {
        console.error(err);
        showAlert(alertId, 'Network error. Please try again.', 'error');
    }
}

// Fetch and display bookings for the owner's hotels
async function loadOwnerBookings() {
    const listContainer = document.getElementById('owner-bookings-list');
    if (!listContainer) return;

    listContainer.innerHTML = '<tr><td colspan="6" class="text-center">Loading reservations...</td></tr>';

    try {
        const response = await fetch(`${API_BASE_URL}/owner/bookings`, {
            method: 'GET',
            headers: getAuthHeaders()
        });

        if (!response.ok) {
            listContainer.innerHTML = '<tr><td colspan="6" class="text-center" style="color: var(--danger);">Failed to load bookings.</td></tr>';
            return;
        }

        const bookings = await response.json();
        renderOwnerBookings(bookings, listContainer);
    } catch (err) {
        console.error(err);
        listContainer.innerHTML = '<tr><td colspan="6" class="text-center" style="color: var(--danger);">Network error occurred.</td></tr>';
    }
}

// Render bookings list for owner
function renderOwnerBookings(bookings, container) {
    if (!bookings || bookings.length === 0) {
        container.innerHTML = '<tr><td colspan="6" class="text-center">No bookings have been made for your hotels yet.</td></tr>';
        return;
    }

    container.innerHTML = '';
    bookings.forEach(b => {
        const row = document.createElement('tr');
        
        const checkinStr = new Date(b.checkInDate).toLocaleDateString();
        const checkoutStr = new Date(b.checkOutDate).toLocaleDateString();
        
        let statusClass = 'status-pending';
        if (b.status === 'Confirmed') statusClass = 'status-confirmed';
        else if (b.status === 'Cancelled') statusClass = 'status-cancelled';
        else if (b.status === 'Completed') statusClass = 'status-completed';

        row.innerHTML = `
            <td><strong>${b.hotelName}</strong><br><span style="font-size: 0.85rem; color: var(--text-secondary);">Room ${b.roomNumber} (${b.categoryName})</span></td>
            <td><strong>${b.userName}</strong></td>
            <td>${checkinStr}</td>
            <td>${checkoutStr}</td>
            <td style="font-weight: 600; color: #a78bfa;">₹${b.totalAmount}</td>
            <td><span class="status-badge ${statusClass}">${b.status}</span></td>
        `;
        container.appendChild(row);
    });
}

// DOM Setup
document.addEventListener('DOMContentLoaded', () => {
    // Determine context
    const listContainer = document.getElementById('owner-hotels-list');
    if (listContainer) {
        loadOwnerHotels();
    }

    const bookingsContainer = document.getElementById('owner-bookings-list');
    if (bookingsContainer) {
        loadOwnerBookings();
    }

    const addHotelForm = document.getElementById('add-hotel-form');
    if (addHotelForm) {
        addHotelForm.addEventListener('submit', addHotelProperty);
    }

    const addRoomForm = document.getElementById('add-room-form');
    if (addRoomForm) {
        addRoomForm.addEventListener('submit', addRoomToHotel);
        loadCategoriesDropdown();
        loadOwnerHotelsDropdown();
    }
});

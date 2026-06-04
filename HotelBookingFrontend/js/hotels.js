// Hotels Service for Hotel Booking Frontend
let currentHotelRooms = [];

// Fetch and display all hotels
// Fetch and display all hotels
async function loadAllHotels() {
    const grid = document.getElementById('hotels-grid');
    if (!grid) return;

    grid.innerHTML = '<p class="text-center" style="grid-column: 1/-1;">Loading hotels...</p>';

    // Set today as min date for search fields
    const today = new Date().toISOString().split('T')[0];
    const searchCheckin = document.getElementById('search-checkin');
    const searchCheckout = document.getElementById('search-checkout');
    if (searchCheckin && searchCheckout) {
        searchCheckin.min = today;
        searchCheckout.min = today;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/hotels`);
        const hotels = await response.json();

        renderHotels(hotels, grid);
    } catch (err) {
        console.error(err);
        grid.innerHTML = '<p class="text-center" style="grid-column: 1/-1; color: var(--danger);">Failed to load hotels. Check API status.</p>';
    }
}

// Search hotels by city/state and apply advanced filters
async function searchHotels(event) {
    if (event) event.preventDefault();

    const searchInput = document.getElementById('search-query')?.value.trim() || '';
    const category = document.getElementById('search-category')?.value || 'All';
    const rawPrice = document.getElementById('search-price')?.value || '';
    const maxPrice = parseFloat(rawPrice) || Infinity;
    const checkinVal = document.getElementById('search-checkin')?.value || '';
    const checkoutVal = document.getElementById('search-checkout')?.value || '';

    // If we are on index.html, redirect to hotels.html with the search query parameters
    const isIndexPage = window.location.pathname.includes('index.html') || 
                        window.location.pathname.endsWith('/') || 
                        window.location.pathname === '';
    if (isIndexPage) {
        const queryParams = new URLSearchParams();
        if (searchInput) queryParams.set('search', searchInput);
        if (category && category !== 'All') queryParams.set('category', category);
        if (rawPrice) queryParams.set('price', rawPrice);
        if (checkinVal) queryParams.set('checkin', checkinVal);
        if (checkoutVal) queryParams.set('checkout', checkoutVal);
        
        window.location.href = `/hotels.html?${queryParams.toString()}`;
        return;
    }

    const grid = document.getElementById('hotels-grid');
    if (!grid) return;

    grid.innerHTML = '<p class="text-center" style="grid-column: 1/-1;">Searching stays...</p>';

    try {
        let hotels = [];

        // 1. Fetch matching hotels by location
        if (searchInput) {
            const response = await fetch(`${API_BASE_URL}/hotels/search?city=${encodeURIComponent(searchInput)}`);
            hotels = await response.json();
            
            if (hotels.length === 0) {
                const stateResponse = await fetch(`${API_BASE_URL}/hotels/search?state=${encodeURIComponent(searchInput)}`);
                hotels = await stateResponse.json();
            }
        } else {
            // Fetch all hotels if location is blank but other filters are set
            const response = await fetch(`${API_BASE_URL}/hotels`);
            hotels = await response.json();
        }

        // 2. Perform room-level filtering for each hotel
        const filteredHotels = [];

        hotels.forEach(hotel => {
            const matchedRooms = hotel.rooms.filter(room => {
                if (!room.isAvailable) return false;
                if (category !== 'All' && room.categoryName !== category) return false;
                if (room.pricePerNight > maxPrice) return false;

                if (checkinVal && checkoutVal) {
                    const ci = new Date(checkinVal);
                    const co = new Date(checkoutVal);
                    ci.setHours(0,0,0,0);
                    co.setHours(0,0,0,0);

                    if (ci >= co) return false;

                    const hasOverlap = room.bookedIntervals.some(b => {
                        const bci = new Date(b.checkInDate);
                        const bco = new Date(b.checkOutDate);
                        bci.setHours(0,0,0,0);
                        bco.setHours(0,0,0,0);

                        return ci < bco && bci < co;
                    });
                    return !hasOverlap;
                }
                return true;
            });

            // Keep hotel only if it contains rooms matching the criteria
            if (matchedRooms.length > 0) {
                // Duplicate hotel object and attach filtered rooms
                const filteredHotel = { ...hotel, rooms: matchedRooms };
                filteredHotels.push(filteredHotel);
            }
        });

        renderHotels(filteredHotels, grid);
    } catch (err) {
        console.error(err);
        grid.innerHTML = '<p class="text-center" style="grid-column: 1/-1; color: var(--danger);">Failed to search stays.</p>';
    }
}

// Render list of hotels to target container
function renderHotels(hotels, container) {
    if (!hotels || hotels.length === 0) {
        container.innerHTML = '<p class="text-center" style="grid-column: 1/-1;">No hotels found matching the filter criteria.</p>';
        return;
    }

    // Read current global search terms to build detail parameters
    const category = document.getElementById('search-category')?.value || 'All';
    const maxPrice = document.getElementById('search-price')?.value || '';
    const checkin = document.getElementById('search-checkin')?.value || '';
    const checkout = document.getElementById('search-checkout')?.value || '';

    container.innerHTML = '';
    hotels.forEach(hotel => {
        const categories = [...new Set(hotel.rooms.map(r => r.categoryName))];
        const allAmenities = [...new Set(hotel.rooms.flatMap(r => r.roomAmenities.map(a => a.amenityName)))].slice(0, 5);
        
        const prices = hotel.rooms.map(r => r.pricePerNight);
        const startingPriceHtml = prices.length > 0 
            ? `Starting from <strong style="color: #a78bfa; font-size: 1.25rem;">₹${Math.min(...prices)}</strong>/night`
            : '<span style="color: var(--text-muted);">No matching rooms</span>';

        const detailsUrl = `/hotel-details.html?id=${hotel.hotelId}&category=${category}&price=${maxPrice}&checkin=${checkin}&checkout=${checkout}`;

        const hotelCard = document.createElement('div');
        hotelCard.className = 'glass-card';
        hotelCard.innerHTML = `
            <h3 style="margin-bottom: 0.25rem;">${hotel.hotelName}</h3>
            <div class="hotel-location">📍 ${hotel.city}, ${hotel.state}</div>
            <p style="font-size: 0.9rem; margin-bottom: 1.2rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; height: 2.7rem;">
                ${hotel.description || 'No description available.'}
            </p>
            
            <div style="margin-bottom: 1.2rem;">
                <div style="font-size: 0.8rem; text-transform: uppercase; color: var(--text-muted); font-weight: 700; margin-bottom: 0.4rem;">Room Types Available</div>
                <div class="amenities-list">
                    ${categories.length > 0 
                        ? categories.map(c => `<span class="badge badge-primary">${c}</span>`).join('') 
                        : '<span class="badge">None</span>'}
                </div>
            </div>

            <div style="margin-bottom: 1.5rem;">
                <div style="font-size: 0.8rem; text-transform: uppercase; color: var(--text-muted); font-weight: 700; margin-bottom: 0.4rem;">Featured Room Amenities</div>
                <div class="amenities-list">
                    ${allAmenities.length > 0 
                        ? allAmenities.map(a => `<span class="badge badge-secondary">${a}</span>`).join('') 
                        : '<span class="badge">Varies by room</span>'}
                </div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-color); padding-top: 1rem; margin-top: 1rem;">
                <div>${startingPriceHtml}</div>
                <a href="${detailsUrl}" class="btn btn-outline" style="padding: 0.5rem 1rem; font-size: 0.85rem;">View Details</a>
            </div>
        `;
        container.appendChild(hotelCard);
    });
}

// Reset search input values
function resetGlobalSearch() {
    const form = document.getElementById('global-search-form');
    if (form) form.reset();
    loadAllHotels();
}

// Load detail page contents
async function loadHotelDetails() {
    const params = new URLSearchParams(window.location.search);
    const hotelId = params.get('id');
    if (!hotelId) {
        window.location.href = '/hotels.html';
        return;
    }

    const titleEl = document.getElementById('details-hotel-name');
    const locationEl = document.getElementById('details-hotel-location');
    const descEl = document.getElementById('details-hotel-description');
    const addressEl = document.getElementById('details-hotel-address');
    const roomsContainer = document.getElementById('rooms-list-container');

    if (!roomsContainer) return;

    roomsContainer.innerHTML = '<p>Loading rooms...</p>';

    try {
        const response = await fetch(`${API_BASE_URL}/hotels/${hotelId}`);
        if (!response.ok) {
            alert('Hotel not found.');
            window.location.href = '/hotels.html';
            return;
        }

        const hotel = await response.json();

        // Populate elements
        if (titleEl) titleEl.textContent = hotel.hotelName;
        if (locationEl) locationEl.textContent = `📍 ${hotel.city}, ${hotel.state} - ${hotel.pincode}`;
        if (descEl) descEl.textContent = hotel.description || 'No description provided by the owner.';
        if (addressEl) addressEl.innerHTML = `<strong>Full Address:</strong><br>${hotel.address}, ${hotel.city}, ${hotel.state} - ${hotel.pincode}`;

        // Populate rooms
        currentHotelRooms = hotel.rooms || [];
        
        // Setup filter date mins
        const today = new Date().toISOString().split('T')[0];
        const checkinInput = document.getElementById('filter-checkin');
        const checkoutInput = document.getElementById('filter-checkout');
        if (checkinInput && checkoutInput) {
            checkinInput.min = today;
            checkoutInput.min = today;
        }

        // Pre-populate filter values from URL params if present
        const categoryParam = params.get('category');
        const priceParam = params.get('price');
        const checkinParam = params.get('checkin');
        const checkoutParam = params.get('checkout');

        let autoApplyFilters = false;

        if (categoryParam && categoryParam !== 'All') {
            const el = document.getElementById('filter-category');
            if (el) { el.value = categoryParam; autoApplyFilters = true; }
        }
        if (priceParam && priceParam !== 'Infinity' && priceParam !== '') {
            const el = document.getElementById('filter-price');
            if (el) { el.value = priceParam; autoApplyFilters = true; }
        }
        if (checkinParam) {
            const el = document.getElementById('filter-checkin');
            if (el) { el.value = checkinParam; autoApplyFilters = true; }
        }
        if (checkoutParam) {
            const el = document.getElementById('filter-checkout');
            if (el) { el.value = checkoutParam; autoApplyFilters = true; }
        }

        if (autoApplyFilters) {
            applyRoomFilters();
        } else {
            renderRooms(currentHotelRooms, roomsContainer, hotel.hotelName);
        }
    } catch (err) {
        console.error(err);
        roomsContainer.innerHTML = '<p style="color: var(--danger);">Failed to load rooms info.</p>';
    }
}

// Render room cards for a specific hotel detail view
function renderRooms(rooms, container, hotelName) {
    if (!rooms || rooms.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted);">No rooms listed for this hotel currently.</p>';
        return;
    }

    container.innerHTML = '';
    
    // Sort: available rooms first, then by category
    const sortedRooms = [...rooms].sort((a, b) => (b.isAvailable - a.isAvailable));

    sortedRooms.forEach(room => {
        const isAvailable = room.isAvailable;
        const roomCard = document.createElement('div');
        roomCard.className = 'room-card';
        
        // Disable booking if room is occupied
        const actionButtonHtml = isAvailable
            ? `<button onclick="bookRoomRedirect(${room.roomId}, '${room.roomNumber}', '${room.categoryName}', ${room.pricePerNight}, '${encodeURIComponent(hotelName)}')" class="btn btn-primary">Book Now</button>`
            : `<button class="btn btn-outline" style="cursor: not-allowed; opacity: 0.6;" disabled>Not Available</button>`;

        roomCard.innerHTML = `
            <div class="room-info">
                <h3>
                    Room ${room.roomNumber} 
                    <span class="badge badge-primary">${room.categoryName}</span>
                    ${isAvailable ? '<span class="badge" style="background: rgba(16, 185, 129, 0.1); border-color: rgba(16, 185, 129, 0.3); color: #34d399;">Available</span>' : '<span class="badge" style="background: rgba(239, 68, 68, 0.1); border-color: rgba(239, 68, 68, 0.3); color: #f87171;">Occupied</span>'}
                </h3>
                <p style="font-size: 0.9rem; margin-bottom: 0.5rem; color: var(--text-secondary);">Max Guests Allowed: <strong>${room.maxGuests}</strong></p>
                <div class="amenities-list" style="margin-top: 0.5rem;">
                    ${room.roomAmenities && room.roomAmenities.length > 0 
                        ? room.roomAmenities.map(a => `<span class="badge badge-secondary">${a.amenityName}</span>`).join('') 
                        : '<span class="badge">Standard Amenities</span>'}
                </div>
            </div>
            <div class="room-actions" style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 0.5rem;">
                <div class="room-price">₹${room.pricePerNight} <span>/ night</span></div>
                ${actionButtonHtml}
            </div>
        `;
        container.appendChild(roomCard);
    });
}

// Check auth status. If not logged in, redirect to login page. Otherwise go to booking form.
function bookRoomRedirect(roomId, roomNumber, categoryName, price, hotelName) {
    const checkin = document.getElementById('filter-checkin')?.value || '';
    const checkout = document.getElementById('filter-checkout')?.value || '';
    
    let targetUrl = `/booking.html?roomId=${roomId}&roomNo=${roomNumber}&category=${categoryName}&price=${price}&hotel=${hotelName}`;
    if (checkin && checkout) {
        targetUrl += `&checkin=${checkin}&checkout=${checkout}`;
    }

    if (!isAuthenticated()) {
        alert('Authentication required: Please log in to complete your booking.');
        localStorage.setItem('redirectAfterLogin', targetUrl);
        window.location.href = '/login.html';
    } else {
        window.location.href = targetUrl;
    }
}

// Apply selected filters to the room list in hotel details page
function applyRoomFilters() {
    const category = document.getElementById('filter-category').value;
    const maxPrice = parseFloat(document.getElementById('filter-price').value) || Infinity;
    const checkinVal = document.getElementById('filter-checkin').value;
    const checkoutVal = document.getElementById('filter-checkout').value;

    let filtered = currentHotelRooms;

    // 1. Filter by category
    if (category !== 'All') {
        filtered = filtered.filter(r => r.categoryName === category);
    }

    // 2. Filter by price
    filtered = filtered.filter(r => r.pricePerNight <= maxPrice);

    // 3. Filter by date availability
    if (checkinVal && checkoutVal) {
        const ci = new Date(checkinVal);
        const co = new Date(checkoutVal);
        ci.setHours(0,0,0,0);
        co.setHours(0,0,0,0);

        if (ci >= co) {
            alert('Check-out date must be after check-in date.');
            return;
        }

        filtered = filtered.filter(room => {
            // Check if dates overlap with room's booked intervals
            const hasOverlap = room.bookedIntervals.some(b => {
                const bci = new Date(b.checkInDate);
                const bco = new Date(b.checkOutDate);
                bci.setHours(0,0,0,0);
                bco.setHours(0,0,0,0);

                return ci < bco && bci < co;
            });
            return !hasOverlap;
        });
    }

    // Render filtered rooms
    const roomsContainer = document.getElementById('rooms-list-container');
    const titleEl = document.getElementById('details-hotel-name');
    renderRooms(filtered, roomsContainer, titleEl ? titleEl.textContent : 'Hotel');
}

// Reset filter inputs and render full list
function resetRoomFilters() {
    document.getElementById('room-filter-form').reset();
    const roomsContainer = document.getElementById('rooms-list-container');
    const titleEl = document.getElementById('details-hotel-name');
    renderRooms(currentHotelRooms, roomsContainer, titleEl ? titleEl.textContent : 'Hotel');
}

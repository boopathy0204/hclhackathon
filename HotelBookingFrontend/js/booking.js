// Booking Service for Hotel Booking Frontend

let roomPricePerNight = 0;

// Initialize the booking page details from query string
function initBookingPage() {
    const params = new URLSearchParams(window.location.search);
    const roomId = params.get('roomId');
    const roomNo = params.get('roomNo');
    const category = params.get('category');
    const price = params.get('price');
    const hotel = decodeURIComponent(params.get('hotel') || '');

    if (!roomId || !price) {
        alert('Invalid booking selection. Redirecting to home.');
        window.location.href = '/index.html';
        return;
    }

    roomPricePerNight = parseFloat(price);

    // Populate UI elements
    document.getElementById('booking-room-id').value = roomId;
    document.getElementById('summary-hotel-name').textContent = hotel || 'Premium Partner Hotel';
    document.getElementById('summary-room-no').textContent = roomNo || 'N/A';
    document.getElementById('summary-category').textContent = category || 'Standard';
    document.getElementById('summary-price-night').textContent = `₹${roomPricePerNight}`;

    // Set minimum date constraints
    const today = new Date().toISOString().split('T')[0];
    const checkinInput = document.getElementById('checkin-date');
    const checkoutInput = document.getElementById('checkout-date');

    const checkinVal = params.get('checkin');
    const checkoutVal = params.get('checkout');

    if (checkinInput && checkoutInput) {
        checkinInput.min = today;
        checkoutInput.min = today;

        if (checkinVal && checkoutVal) {
            checkinInput.value = checkinVal;
            checkoutInput.value = checkoutVal;
        } else {
            // Default: today and tomorrow
            checkinInput.value = today;
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            checkoutInput.value = tomorrow.toISOString().split('T')[0];
        }

        // Attach listeners for dynamic price computation
        checkinInput.addEventListener('change', calculateBookingTotal);
        checkoutInput.addEventListener('change', calculateBookingTotal);

        // Run initial calculation
        calculateBookingTotal();
    }
}

// Dynamically compute nights and total amount
function calculateBookingTotal() {
    const checkinVal = document.getElementById('checkin-date').value;
    const checkoutVal = document.getElementById('checkout-date').value;
    const nightsEl = document.getElementById('summary-nights');
    const totalEl = document.getElementById('summary-total-price');
    const submitBtn = document.getElementById('submit-booking-btn');

    if (!checkinVal || !checkoutVal) return;

    const checkin = new Date(checkinVal);
    const checkout = new Date(checkoutVal);

    // Reset date hours to ensure clean day calculation
    checkin.setHours(0,0,0,0);
    checkout.setHours(0,0,0,0);

    const diffTime = checkout.getTime() - checkin.getTime();
    const nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (nights > 0) {
        nightsEl.textContent = `${nights} Night(s)`;
        const total = (nights * roomPricePerNight).toFixed(2);
        totalEl.textContent = `₹${total}`;
        if (submitBtn) submitBtn.disabled = false;
        
        // Hide potential validation errors
        const alertEl = document.getElementById('booking-alert');
        if (alertEl) alertEl.style.display = 'none';
    } else {
        nightsEl.textContent = 'Invalid Dates';
        totalEl.textContent = '₹0.00';
        if (submitBtn) submitBtn.disabled = true;
        showAlert('booking-alert', 'Check-out date must be after check-in date.', 'error');
    }
}

// Handle form submission
async function submitBooking(event) {
    event.preventDefault();

    const roomId = parseInt(document.getElementById('booking-room-id').value);
    const checkInDate = document.getElementById('checkin-date').value;
    const checkOutDate = document.getElementById('checkout-date').value;

    const alertId = 'booking-alert';

    try {
        const response = await fetch(`${API_BASE_URL}/bookings`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ roomId, checkInDate, checkOutDate })
        });

        const data = await response.json();

        if (response.ok) {
            showAlert(alertId, 'Room booked successfully! Loading history...', 'success');
            setTimeout(() => {
                window.location.href = '/history.html';
            }, 2000);
        } else {
            showAlert(alertId, data.message || 'Failed to make booking. Ensure room is available.', 'error');
        }
    } catch (err) {
        console.error(err);
        showAlert(alertId, 'Network error. Please try again.', 'error');
    }
}

// Listen for loading the page
document.addEventListener('DOMContentLoaded', () => {
    const bookingForm = document.getElementById('booking-form');
    if (bookingForm) {
        bookingForm.addEventListener('submit', submitBooking);
        initBookingPage();
    }
});

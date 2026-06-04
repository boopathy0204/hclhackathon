// History Service for Hotel Booking Frontend

let activeRebookingId = null;

// Load user's booking history
async function loadHistory() {
    const tableBody = document.getElementById('history-table-body');
    if (!tableBody) return;

    tableBody.innerHTML = '<tr><td colspan="7" class="text-center">Loading booking records...</td></tr>';

    try {
        const response = await fetch(`${API_BASE_URL}/bookings/history`, {
            method: 'GET',
            headers: getAuthHeaders()
        });

        if (!response.ok) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center style="color: var(--danger);">Failed to load history records.</td></tr>';
            return;
        }

        const bookings = await response.json();
        renderHistory(bookings, tableBody);
    } catch (err) {
        console.error(err);
        tableBody.innerHTML = '<tr><td colspan="7" class="text-center" style="color: var(--danger);">Network error occurred.</td></tr>';
    }
}

// Render history records
function renderHistory(bookings, container) {
    if (!bookings || bookings.length === 0) {
        container.innerHTML = '<tr><td colspan="7" class="text-center">You have no booking records. <a href="/hotels.html" style="color: #a78bfa;">Browse hotels now!</a></td></tr>';
        return;
    }

    container.innerHTML = '';
    bookings.forEach(b => {
        const row = document.createElement('tr');
        
        const checkinStr = new Date(b.checkInDate).toLocaleDateString();
        const checkoutStr = new Date(b.checkOutDate).toLocaleDateString();
        const bookingDateStr = new Date(b.bookingDate).toLocaleDateString();
        
        let statusClass = 'status-pending';
        if (b.status === 'Confirmed') statusClass = 'status-confirmed';
        else if (b.status === 'Cancelled') statusClass = 'status-cancelled';
        else if (b.status === 'Completed') statusClass = 'status-completed';

        const canCancel = b.status === 'Confirmed' || b.status === 'Pending';
        const cancelBtnHtml = canCancel 
            ? `<button onclick="cancelBooking(${b.bookingId})" class="btn btn-danger" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; border-radius: var(--radius-sm);">Cancel</button>`
            : '';

        row.innerHTML = `
            <td><strong>${b.hotelName}</strong><br><span style="font-size: 0.85rem; color: var(--text-secondary);">Room ${b.roomNumber} (${b.categoryName})</span></td>
            <td>${bookingDateStr}</td>
            <td>${checkinStr}</td>
            <td>${checkoutStr}</td>
            <td style="font-weight: 600; color: #a78bfa;">₹${b.totalAmount}</td>
            <td><span class="status-badge ${statusClass}">${b.status}</span></td>
            <td>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                    <button onclick="openRebookModal(${b.bookingId}, '${encodeURIComponent(b.hotelName)}', '${b.roomNumber}', ${b.pricePerNight})" class="btn btn-secondary" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; border-radius: var(--radius-sm);">Book Again</button>
                    ${cancelBtnHtml}
                </div>
            </td>
        `;
        container.appendChild(row);
    });
}

// Cancel an existing booking record
async function cancelBooking(bookingId) {
    if (!confirm('Are you sure you want to cancel this booking?')) return;

    const alertId = 'history-alert';

    try {
        const response = await fetch(`${API_BASE_URL}/bookings/cancel/${bookingId}`, {
            method: 'POST',
            headers: getAuthHeaders()
        });

        const data = await response.json();

        if (response.ok) {
            showAlert(alertId, 'Booking cancelled successfully!', 'success');
            loadHistory();
        } else {
            showAlert(alertId, data.message || 'Failed to cancel booking.', 'error');
        }
    } catch (err) {
        console.error(err);
        showAlert(alertId, 'Network error. Could not cancel.', 'error');
    }
}

// Open Rebook Modal and set fields
function openRebookModal(bookingId, hotelNameEncoded, roomNumber, price) {
    activeRebookingId = bookingId;
    const hotelName = decodeURIComponent(hotelNameEncoded);
    
    // Set UI texts in modal
    document.getElementById('rebook-hotel-name').textContent = hotelName;
    document.getElementById('rebook-room-no').textContent = roomNumber;
    document.getElementById('rebook-price-night').textContent = `₹${price}`;

    // Set default dates (today and tomorrow)
    const today = new Date().toISOString().split('T')[0];
    const checkinInput = document.getElementById('rebook-checkin');
    const checkoutInput = document.getElementById('rebook-checkout');
    
    if (checkinInput && checkoutInput) {
        checkinInput.min = today;
        checkoutInput.min = today;
        checkinInput.value = today;
        
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        checkoutInput.value = tomorrow.toISOString().split('T')[0];
    }

    // Display modal
    const modal = document.getElementById('rebook-modal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

// Close Rebook Modal
function closeRebookModal() {
    const modal = document.getElementById('rebook-modal');
    if (modal) {
        modal.style.display = 'none';
    }
    activeRebookingId = null;
}

// Submit Rebooking
async function submitRebook(event) {
    if (event) event.preventDefault();

    if (!activeRebookingId) return;

    const checkInDate = document.getElementById('rebook-checkin').value;
    const checkOutDate = document.getElementById('rebook-checkout').value;
    const alertId = 'history-alert';

    try {
        const response = await fetch(`${API_BASE_URL}/bookings/rebook/${activeRebookingId}`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ checkInDate, checkOutDate })
        });

        const data = await response.json();

        if (response.ok) {
            closeRebookModal();
            showAlert(alertId, 'Rebooked successfully! Relist history...', 'success');
            loadHistory();
        } else {
            showAlert(alertId, data.message || 'Rebook failed. Check availability.', 'error');
        }
    } catch (err) {
        console.error(err);
        showAlert(alertId, 'Network error. Could not book.', 'error');
    }
}

// Run history setup on content load
document.addEventListener('DOMContentLoaded', () => {
    const table = document.getElementById('history-table-body');
    if (table) {
        loadHistory();
    }
    
    const rebookForm = document.getElementById('rebook-form');
    if (rebookForm) {
        rebookForm.addEventListener('submit', submitRebook);
    }
});

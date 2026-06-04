// Authentication Service for Hotel Booking Frontend
const API_BASE_URL = 'http://localhost:5000/api';

// Get token from localStorage
function getToken() {
    return localStorage.getItem('token');
}

// Get logged in user details from localStorage
function getUser() {
    const userJson = localStorage.getItem('user');
    if (!userJson) return null;
    try {
        return JSON.parse(userJson);
    } catch (e) {
        return null;
    }
}

// Check if user is logged in
function isAuthenticated() {
    return getToken() !== null;
}

// Log out user
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login.html';
}

// Get authorization headers for API calls
function getAuthHeaders(contentType = 'application/json') {
    const headers = {};
    if (contentType) {
        headers['Content-Type'] = contentType;
    }
    const token = getToken();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
}

// Helper to show alert banner
function showAlert(elementId, message, type = 'success') {
    const alertDiv = document.getElementById(elementId);
    if (!alertDiv) return;
    
    alertDiv.textContent = message;
    alertDiv.className = `alert alert-${type}`;
    alertDiv.style.display = 'block';
    
    // Auto scroll to alert
    alertDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    
    // Hide alert after 5 seconds
    setTimeout(() => {
        alertDiv.style.display = 'none';
    }, 5000);
}

// Check page permissions
function checkPermissions() {
    const user = getUser();
    const currentPath = window.location.pathname;

    // Owner pages check
    if (currentPath.includes('/owner/')) {
        if (!user || user.role !== 'HotelOwner') {
            alert('Access Denied: Owner account required.');
            window.location.href = '/login.html';
        }
    }
    
    // Protected pages for regular customers
    if (currentPath.includes('/booking.html') || currentPath.includes('/history.html')) {
        if (!isAuthenticated()) {
            // Store redirect path
            localStorage.setItem('redirectAfterLogin', window.location.href);
            window.location.href = '/login.html';
        }
    }
}

// Dynamically generate the navigation bar based on login state and role
function updateNavBar() {
    const container = document.querySelector('.nav-container');
    if (!container) return;

    const user = getUser();
    
    // Generate navigation links
    let navLinksHtml = `<a href="/index.html">Home</a>`;
    navLinksHtml += `<a href="/hotels.html">Browse Hotels</a>`;
    
    if (user) {
        if (user.role === 'HotelOwner') {
            navLinksHtml += `<a href="/owner/my-hotels.html">My Hotels</a>`;
            navLinksHtml += `<a href="/owner/add-hotel.html">Add Hotel</a>`;
        } else {
            navLinksHtml += `<a href="/history.html">Booking History</a>`;
        }
    }

    // Generate auth buttons
    let authSectionHtml = '';
    if (user) {
        authSectionHtml = `
            <div style="display: flex; align-items: center; gap: 1rem;">
                <span style="font-size: 0.9rem; color: var(--text-secondary);">
                    Hi, <strong style="color: var(--text-primary);">${user.name}</strong> (${user.role})
                </span>
                <button onclick="logout()" class="btn-nav-action" style="background: var(--accent-gradient);">Log Out</button>
            </div>
        `;
    } else {
        authSectionHtml = `
            <div style="display: flex; align-items: center; gap: 1rem;">
                <a href="/login.html">Log In</a>
                <a href="/register.html" class="btn-nav-action">Register</a>
            </div>
        `;
    }

    container.innerHTML = `
        <a href="/index.html" class="logo">🏨 Stay<span>Glow</span></a>
        <nav>
            ${navLinksHtml}
        </nav>
        ${authSectionHtml}
    `;
}

// Run basic initializations on script load
document.addEventListener('DOMContentLoaded', () => {
    updateNavBar();
    checkPermissions();
});

// Initialize Profile
document.addEventListener('DOMContentLoaded', function() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }
    
    // Load user data
    loadUserData(currentUser);
    
    // Setup navigation
    setupNavigation();
    
    // Setup forms
    setupForms(currentUser);
    
    // Load bookings
    loadMyBookings(currentUser.id);
});

// Load User Data
function loadUserData(user) {
    document.getElementById('userName').textContent = `${user.firstName} ${user.lastName}`;
    document.getElementById('userEmail').textContent = user.email;
    
    document.getElementById('profileFirstName').value = user.firstName;
    document.getElementById('profileLastName').value = user.lastName;
    document.getElementById('profileEmail').value = user.email;
    document.getElementById('profilePhone').value = user.phone || '';
}

// Setup Navigation
function setupNavigation() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remove active class from all links
            document.querySelectorAll('.nav-link').forEach(l => {
                l.classList.remove('active');
            });
            
            // Add active class to clicked link
            this.classList.add('active');
            
            // Show corresponding section
            const target = this.getAttribute('href').substring(1);
            document.querySelectorAll('.profile-section').forEach(section => {
                section.classList.remove('active');
            });
            document.getElementById(target).classList.add('active');
        });
    });
}

// Setup Forms
function setupForms(user) {
    // Profile form
    document.getElementById('profileForm').addEventListener('submit', function(e) {
        e.preventDefault();
        updateProfile(user.id);
    });
    
    // Security form
    document.getElementById('securityForm').addEventListener('submit', function(e) {
        e.preventDefault();
        updatePassword(user.id);
    });
}

// Update Profile
function updateProfile(userId) {
    const data = db.getData();
    const userIndex = data.users.findIndex(u => u.id === userId);
    
    if (userIndex === -1) return;
    
    const user = data.users[userIndex];
    user.firstName = document.getElementById('profileFirstName').value;
    user.lastName = document.getElementById('profileLastName').value;
    user.email = document.getElementById('profileEmail').value;
    user.phone = document.getElementById('profilePhone').value;
    
    // Update local storage
    data.users[userIndex] = user;
    db.saveData(data);
    
    // Update current user in local storage
    localStorage.setItem('currentUser', JSON.stringify(user));
    
    // Update UI
    loadUserData(user);
    
    Swal.fire('Muvaffaqiyatli!', 'Profil yangilandi', 'success');
}

// Update Password
function updatePassword(userId) {
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    const data = db.getData();
    const userIndex = data.users.findIndex(u => u.id === userId);
    
    if (userIndex === -1) return;
    
    const user = data.users[userIndex];
    
    // Check current password
    if (user.password !== currentPassword) {
        Swal.fire('Xatolik', 'Joriy parol noto\'g\'ri', 'error');
        return;
    }
    
    // Check new passwords match
    if (newPassword !== confirmPassword) {
        Swal.fire('Xatolik', 'Yangi parollar mos emas', 'error');
        return;
    }
    
    // Update password
    user.password = newPassword;
    data.users[userIndex] = user;
    db.saveData(data);
    
    // Clear form
    document.getElementById('securityForm').reset();
    
    Swal.fire('Muvaffaqiyatli!', 'Parol yangilandi', 'success');
}

// Load My Bookings
function loadMyBookings(userId) {
    const bookings = db.getBookings().filter(b => b.userId === userId);
    const schedules = db.getSchedules();
    const routes = db.getRoutes();
    
    const tableBody = document.querySelector('#myBookingsTable tbody');
    
    if (bookings.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-muted py-4">
                    <i class="fas fa-ticket-alt fa-2x mb-3 d-block"></i>
                    Hali sizda bronlar mavjud emas
                </td>
            </tr>
        `;
        return;
    }
    
    const html = bookings.map(booking => {
        const schedule = schedules.find(s => s.id === booking.scheduleId);
        const route = schedule ? routes.find(r => r.id === schedule.routeId) : null;
        
        return `
            <tr>
                <td>${booking.id}</td>
                <td>${route ? `${route.fromCity} → ${route.toCity}` : 'Noma\'lum'}</td>
                <td>${schedule ? new Date(schedule.departureTime).toLocaleDateString('uz-UZ') : 'Noma\'lum'}</td>
                <td>${booking.seatNumber}</td>
                <td>${booking.totalPrice.toLocaleString()} so'm</td>
                <td>
                    <span class="badge ${booking.status === 'confirmed' ? 'bg-success' : 'bg-warning'}">
                        ${booking.status}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewBooking(${booking.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    tableBody.innerHTML = html;
}

// View Booking
function viewBooking(bookingId) {
    const booking = db.getBookings().find(b => b.id === bookingId);
    const schedule = db.getSchedules().find(s => s.id === booking.scheduleId);
    const route = schedule ? db.getRoutes().find(r => r.id === schedule.routeId) : null;
    const bus = schedule ? db.getBuses().find(b => b.id === schedule.busId) : null;
    
    Swal.fire({
        title: `Bilet № ${booking.id}`,
        html: `
            <div class="ticket-view p-3">
                <div class="text-center mb-4">
                    <h4><i class="fas fa-bus text-primary"></i> BiletUZ</h4>
                </div>
                <div class="row">
                    <div class="col-6">
                        <p><strong>Yo'lovchi:</strong> ${booking.passengerName}</p>
                        <p><strong>Telefon:</strong> ${booking.passengerPhone}</p>
                        <p><strong>O'rin raqami:</strong> ${booking.seatNumber}</p>
                    </div>
                    <div class="col-6">
                        <p><strong>Yo'nalish:</strong> ${route ? `${route.fromCity} → ${route.toCity}` : 'Noma\'lum'}</p>
                        <p><strong>Avtobus:</strong> ${bus ? bus.busName : 'Noma\'lum'}</p>
                        <p><strong>Ketish vaqti:</strong> ${schedule ? new Date(schedule.departureTime).toLocaleString('uz-UZ') : 'Noma\'lum'}</p>
                    </div>
                </div>
                <div class="text-center mt-4 pt-3 border-top">
                    <h3 class="text-primary">${booking.totalPrice.toLocaleString()} so'm</h3>
                    <small class="text-muted">Bilet raqami: ${booking.id}</small>
                </div>
            </div>
        `,
        showCloseButton: true,
        showConfirmButton: false,
        width: 600
    });
}

// Logout
function logout() {
    Swal.fire({
        title: 'Chiqishni tasdiqlaysizmi?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Ha, chiqish',
        cancelButtonText: 'Bekor qilish'
    }).then((result) => {
        if (result.isConfirmed) {
            localStorage.removeItem('currentUser');
            window.location.href = 'index.html';
        }
    });
}
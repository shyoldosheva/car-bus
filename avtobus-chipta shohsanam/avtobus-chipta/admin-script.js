// Admin State
let currentSection = 'dashboard';
let chart = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    // Check if already logged in
    const admin = localStorage.getItem('adminLoggedIn');
    if (admin === 'true') {
        showAdminPanel();
    }

    // Login form
    document.getElementById('adminLoginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        adminLogin();
    });

    // Settings form
    document.getElementById('adminSettingsForm')?.addEventListener('submit', function(e) {
        e.preventDefault();
        saveSettings();
    });
});

// Admin Login
function adminLogin() {
    const username = document.getElementById('adminUsername').value;
    const password = document.getElementById('adminPassword').value;

    if (db.verifyAdmin(username, password)) {
        localStorage.setItem('adminLoggedIn', 'true');
        showAdminPanel();
        Swal.fire('Muvaffaqiyatli!', 'Admin panelga kirdingiz', 'success');
    } else {
        Swal.fire('Xatolik', 'Login yoki parol noto\'g\'ri', 'error');
    }
}

// Show Admin Panel
function showAdminPanel() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminPanel').classList.remove('d-none');
    loadDashboard();
}

// Toggle Sidebar
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    sidebar.classList.toggle('collapsed');
}

// Show Section
function showSection(section) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.classList.remove('active');
    });
    
    // Remove active class from all nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(section).classList.add('active');
    
    // Set active nav item
    document.querySelector(`.nav-item a[href="#${section}"]`).parentElement.classList.add('active');
    
    // Update page title
    const title = document.querySelector(`.nav-item a[href="#${section}"] span`).textContent;
    document.getElementById('pageTitle').textContent = title;
    
    currentSection = section;
    
    // Load section data
    switch(section) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'bookings':
            loadBookings();
            break;
        case 'schedules':
            loadSchedules();
            break;
        case 'routes':
            loadRoutes();
            break;
        case 'buses':
            loadBuses();
            break;
        case 'users':
            loadUsers();
            break;
        case 'payments':
            loadPayments();
            break;
    }
}

// Load Dashboard
function loadDashboard() {
    const stats = db.getStatistics();
    const bookings = db.getBookings();
    const users = db.getData().users;
    const buses = db.getBuses();
    
    // Update stats
    document.getElementById('totalBookings').textContent = stats.totalBookings;
    document.getElementById('totalUsers').textContent = stats.totalUsers;
    document.getElementById('totalRevenue').textContent = stats.totalRevenue.toLocaleString() + ' so\'m';
    document.getElementById('activeBuses').textContent = buses.length;
    
    // Load recent bookings
    const recentBookings = bookings.slice(-5).reverse();
    const recentBookingsHtml = recentBookings.map(booking => {
        const user = users.find(u => u.id === booking.userId);
        const schedule = db.getSchedules().find(s => s.id === booking.scheduleId);
        const route = schedule ? db.getRoutes().find(r => r.id === schedule.routeId) : null;
        
        return `
            <tr>
                <td>${booking.id}</td>
                <td>${user ? `${user.firstName} ${user.lastName}` : booking.passengerName}</td>
                <td>${route ? `${route.fromCity} → ${route.toCity}` : 'Noma\'lum'}</td>
                <td>${new Date(booking.bookingDate).toLocaleDateString('uz-UZ')}</td>
                <td>
                    <span class="badge ${booking.status === 'confirmed' ? 'bg-success' : 'bg-warning'}">
                        ${booking.status}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewBookingDetails(${booking.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    document.getElementById('recentBookings').innerHTML = recentBookingsHtml;
    
    // Create chart
    createStatsChart();
}

// Create Statistics Chart
function createStatsChart() {
    const ctx = document.getElementById('statsChart').getContext('2d');
    
    if (chart) {
        chart.destroy();
    }
    
    const bookings = db.getBookings();
    const last7Days = Array.from({length: 7}, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - i));
        return date;
    });
    
    const data = last7Days.map(date => {
        const dateStr = date.toDateString();
        return bookings.filter(b => 
            new Date(b.bookingDate).toDateString() === dateStr
        ).length;
    });
    
    const labels = last7Days.map(date => 
        date.toLocaleDateString('uz-UZ', {weekday: 'short'})
    );
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Kunlik bronlar',
                data: data,
                borderColor: '#4361ee',
                backgroundColor: 'rgba(67, 97, 238, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

// Load Bookings
function loadBookings() {
    const bookings = db.getBookings();
    const users = db.getData().users;
    const schedules = db.getSchedules();
    const routes = db.getRoutes();
    
    const html = bookings.map(booking => {
        const user = users.find(u => u.id === booking.userId);
        const schedule = schedules.find(s => s.id === booking.scheduleId);
        const route = schedule ? routes.find(r => r.id === schedule.routeId) : null;
        
        return `
            <tr>
                <td>${booking.id}</td>
                <td>${booking.passengerName}</td>
                <td>${route ? `${route.fromCity} → ${route.toCity}` : 'Noma\'lum'}</td>
                <td>${booking.seatNumber}</td>
                <td>${booking.totalPrice.toLocaleString()} so'm</td>
                <td>${new Date(booking.bookingDate).toLocaleDateString('uz-UZ')}</td>
                <td>
                    <span class="badge ${booking.status === 'confirmed' ? 'bg-success' : 
                        booking.status === 'pending' ? 'bg-warning' : 'bg-danger'}">
                        ${booking.status}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-primary me-1" onclick="editBooking(${booking.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteBooking(${booking.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    document.getElementById('bookingsTable').querySelector('tbody').innerHTML = html;
}

// Load Schedules
function loadSchedules() {
    const schedules = db.getSchedules();
    const routes = db.getRoutes();
    const buses = db.getBuses();
    
    const html = schedules.map(schedule => {
        const route = routes.find(r => r.id === schedule.routeId);
        const bus = buses.find(b => b.id === schedule.busId);
        
        return `
            <tr>
                <td>${schedule.id}</td>
                <td>${route ? `${route.fromCity} → ${route.toCity}` : 'Noma\'lum'}</td>
                <td>${bus ? bus.busName : 'Noma\'lum'}</td>
                <td>${new Date(schedule.departureTime).toLocaleString('uz-UZ')}</td>
                <td>${schedule.price.toLocaleString()} so'm</td>
                <td>${schedule.availableSeats.length}</td>
                <td>
                    <button class="btn btn-sm btn-primary me-1" onclick="editSchedule(${schedule.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteSchedule(${schedule.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    document.getElementById('schedulesTable').querySelector('tbody').innerHTML = html;
}

// Load Routes
function loadRoutes() {
    const routes = db.getRoutes();
    
    const html = routes.map(route => {
        return `
            <tr>
                <td>${route.id}</td>
                <td>${route.fromCity}</td>
                <td>${route.toCity}</td>
                <td>${route.distance} km</td>
                <td>${route.travelTime}</td>
                <td>${route.price ? route.price.toLocaleString() + ' so\'m' : '-'}</td>
                <td>
                    <button class="btn btn-sm btn-primary me-1" onclick="editRoute(${route.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteRoute(${route.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    document.getElementById('routesTable').querySelector('tbody').innerHTML = html;
}

// Load Buses
function loadBuses() {
    const buses = db.getBuses();
    
    const html = buses.map(bus => {
        return `
            <tr>
                <td>${bus.id}</td>
                <td>${bus.busNumber}</td>
                <td>${bus.busName}</td>
                <td>${bus.totalSeats}</td>
                <td>
                    <span class="badge ${bus.busType === 'vip' ? 'bg-warning' : 
                        bus.busType === 'luxury' ? 'bg-info' : 'bg-secondary'}">
                        ${bus.busType}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-primary me-1" onclick="editBus(${bus.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteBus(${bus.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    document.getElementById('busesTable').querySelector('tbody').innerHTML = html;
}

// Load Users
function loadUsers() {
    const users = db.getData().users;
    const bookings = db.getBookings();
    
    const html = users.map(user => {
        const userBookings = bookings.filter(b => b.userId === user.id);
        
        return `
            <tr>
                <td>${user.id}</td>
                <td>${user.firstName} ${user.lastName}</td>
                <td>${user.email}</td>
                <td>${user.phone || '-'}</td>
                <td>${new Date(user.createdAt).toLocaleDateString('uz-UZ')}</td>
                <td>${userBookings.length}</td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="deleteUser(${user.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    document.getElementById('usersTable').querySelector('tbody').innerHTML = html;
}

// Load Payments
function loadPayments() {
    const payments = db.getData().payments;
    
    const html = payments.map(payment => {
        return `
            <tr>
                <td>${payment.id}</td>
                <td>${payment.bookingId}</td>
                <td>${payment.amount.toLocaleString()} so'm</td>
                <td>
                    <span class="badge bg-secondary">
                        ${payment.paymentMethod}
                    </span>
                </td>
                <td>${new Date(payment.paymentDate).toLocaleDateString('uz-UZ')}</td>
                <td>
                    <span class="badge bg-success">
                        ${payment.status}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="viewPayment(${payment.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    document.getElementById('paymentsTable').querySelector('tbody').innerHTML = html;
}

// Show Add Modal
function showAddScheduleModal() {
    document.getElementById('modalTitle').textContent = 'Yangi reys qo\'shish';
    
    const routes = db.getRoutes();
    const buses = db.getBuses();
    
    const routesOptions = routes.map(route => 
        `<option value="${route.id}">${route.fromCity} → ${route.toCity}</option>`
    ).join('');
    
    const busesOptions = buses.map(bus => 
        `<option value="${bus.id}">${bus.busName} (${bus.busNumber})</option>`
    ).join('');
    
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    document.getElementById('modalBody').innerHTML = `
        <form id="addScheduleForm">
            <div class="mb-3">
                <label class="form-label">Yo'nalish</label>
                <select class="form-select" id="scheduleRoute" required>
                    ${routesOptions}
                </select>
            </div>
            <div class="mb-3">
                <label class="form-label">Avtobus</label>
                <select class="form-select" id="scheduleBus" required>
                    ${busesOptions}
                </select>
            </div>
            <div class="mb-3">
                <label class="form-label">Ketish vaqti</label>
                <input type="datetime-local" class="form-control" id="scheduleDeparture" 
                       value="${tomorrow.toISOString().slice(0, 16)}" required>
            </div>
            <div class="mb-3">
                <label class="form-label">Yetib borish vaqti</label>
                <input type="datetime-local" class="form-control" id="scheduleArrival" required>
            </div>
            <div class="mb-3">
                <label class="form-label">Narxi (so'm)</label>
                <input type="number" class="form-control" id="schedulePrice" required>
            </div>
            <div class="mb-3">
                <label class="form-label">Jami o'rinlar</label>
                <input type="number" class="form-control" id="scheduleSeats" value="40" required>
            </div>
            <button type="submit" class="btn btn-primary w-100">Qo'shish</button>
        </form>
    `;
    
    const modal = new bootstrap.Modal(document.getElementById('addModal'));
    modal.show();
    
    // Set arrival time (default: departure + 4 hours)
    document.getElementById('addScheduleForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addSchedule();
    });
}

// Add Schedule
function addSchedule() {
    const schedule = {
        routeId: parseInt(document.getElementById('scheduleRoute').value),
        busId: parseInt(document.getElementById('scheduleBus').value),
        departureTime: document.getElementById('scheduleDeparture').value,
        arrivalTime: document.getElementById('scheduleArrival').value,
        price: parseInt(document.getElementById('schedulePrice').value),
        totalSeats: parseInt(document.getElementById('scheduleSeats').value)
    };
    
    db.createSchedule(schedule);
    
    bootstrap.Modal.getInstance(document.getElementById('addModal')).hide();
    loadSchedules();
    Swal.fire('Muvaffaqiyatli!', 'Yangi reys qo\'shildi', 'success');
}

// Show Add Route Modal
function showAddRouteModal() {
    document.getElementById('modalTitle').textContent = 'Yangi yo\'nalish qo\'shish';
    
    const cities = [
        'Toshkent', 'Samarqand', 'Buxoro', 'Jizzax', 'Andijon',
        'Fargʻona', 'Namangan', 'Qarshi', 'Navoiy', 'Urganch',
        'Nukus', 'Termiz'
    ];
    
    const cityOptions = cities.map(city => 
        `<option value="${city}">${city}</option>`
    ).join('');
    
    document.getElementById('modalBody').innerHTML = `
        <form id="addRouteForm">
            <div class="row g-3">
                <div class="col-md-6">
                    <label class="form-label">Qayerdan</label>
                    <select class="form-select" id="routeFrom" required>
                        <option value="">Tanlang</option>
                        ${cityOptions}
                    </select>
                </div>
                <div class="col-md-6">
                    <label class="form-label">Qayerga</label>
                    <select class="form-select" id="routeTo" required>
                        <option value="">Tanlang</option>
                        ${cityOptions}
                    </select>
                </div>
                <div class="col-md-6">
                    <label class="form-label">Masofa (km)</label>
                    <input type="number" class="form-control" id="routeDistance" required>
                </div>
                <div class="col-md-6">
                    <label class="form-label">Sayohat vaqti</label>
                    <input type="text" class="form-control" id="routeTime" placeholder="4 soat" required>
                </div>
                <div class="col-12">
                    <label class="form-label">Bazaviy narx (so'm)</label>
                    <input type="number" class="form-control" id="routePrice" required>
                </div>
            </div>
            <button type="submit" class="btn btn-primary w-100 mt-3">Qo'shish</button>
        </form>
    `;
    
    const modal = new bootstrap.Modal(document.getElementById('addModal'));
    modal.show();
    
    document.getElementById('addRouteForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addRoute();
    });
}

// Add Route
function addRoute() {
    const route = {
        fromCity: document.getElementById('routeFrom').value,
        toCity: document.getElementById('routeTo').value,
        distance: parseInt(document.getElementById('routeDistance').value),
        travelTime: document.getElementById('routeTime').value,
        price: parseInt(document.getElementById('routePrice').value)
    };
    
    db.createRoute(route);
    
    bootstrap.Modal.getInstance(document.getElementById('addModal')).hide();
    loadRoutes();
    Swal.fire('Muvaffaqiyatli!', 'Yangi yo\'nalish qo\'shildi', 'success');
}

// Show Add Bus Modal
function showAddBusModal() {
    document.getElementById('modalTitle').textContent = 'Yangi avtobus qo\'shish';
    
    document.getElementById('modalBody').innerHTML = `
        <form id="addBusForm">
            <div class="row g-3">
                <div class="col-md-6">
                    <label class="form-label">Avtobus raqami</label>
                    <input type="text" class="form-control" id="busNumber" placeholder="01A123AA" required>
                </div>
                <div class="col-md-6">
                    <label class="form-label">Avtobus nomi</label>
                    <input type="text" class="form-control" id="busName" required>
                </div>
                <div class="col-md-6">
                    <label class="form-label">O'rinlar soni</label>
                    <input type="number" class="form-control" id="busSeats" value="40" required>
                </div>
                <div class="col-md-6">
                    <label class="form-label">Avtobus turi</label>
                    <select class="form-select" id="busType" required>
                        <option value="standart">Standart</option>
                        <option value="comfort">Komfort</option>
                        <option value="luxury">Lyuks</option>
                        <option value="vip">VIP</option>
                    </select>
                </div>
                <div class="col-12">
                    <label class="form-label">Qulayliklar</label>
                    <div class="form-check">
                        <input class="form-check-input" type="checkbox" id="wifi">
                        <label class="form-check-label" for="wifi">WiFi</label>
                    </div>
                    <div class="form-check">
                        <input class="form-check-input" type="checkbox" id="ac">
                        <label class="form-check-label" for="ac">Konditsioner</label>
                    </div>
                    <div class="form-check">
                        <input class="form-check-input" type="checkbox" id="tv">
                        <label class="form-check-label" for="tv">TV</label>
                    </div>
                </div>
            </div>
            <button type="submit" class="btn btn-primary w-100 mt-3">Qo'shish</button>
        </form>
    `;
    
    const modal = new bootstrap.Modal(document.getElementById('addModal'));
    modal.show();
    
    document.getElementById('addBusForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addBus();
    });
}

// Add Bus
function addBus() {
    const amenities = [];
    if (document.getElementById('wifi').checked) amenities.push('WiFi');
    if (document.getElementById('ac').checked) amenities.push('AC');
    if (document.getElementById('tv').checked) amenities.push('TV');
    
    const bus = {
        busNumber: document.getElementById('busNumber').value,
        busName: document.getElementById('busName').value,
        totalSeats: parseInt(document.getElementById('busSeats').value),
        busType: document.getElementById('busType').value,
        amenities: amenities
    };
    
    db.createBus(bus);
    
    bootstrap.Modal.getInstance(document.getElementById('addModal')).hide();
    loadBuses();
    Swal.fire('Muvaffaqiyatli!', 'Yangi avtobus qo\'shildi', 'success');
}

// Edit Functions
function editBooking(id) {
    const booking = db.getBookings().find(b => b.id === id);
    
    Swal.fire({
        title: 'Bronni tahrirlash',
        html: `
            <div class="text-start mb-3">
                <select class="form-select" id="editBookingStatus">
                    <option value="pending" ${booking.status === 'pending' ? 'selected' : ''}>Kutilmoqda</option>
                    <option value="confirmed" ${booking.status === 'confirmed' ? 'selected' : ''}>Tasdiqlangan</option>
                    <option value="cancelled" ${booking.status === 'cancelled' ? 'selected' : ''}>Bekor qilingan</option>
                </select>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Saqlash',
        cancelButtonText: 'Bekor qilish'
    }).then((result) => {
        if (result.isConfirmed) {
            const data = db.getData();
            const bookingIndex = data.bookings.findIndex(b => b.id === id);
            if (bookingIndex > -1) {
                data.bookings[bookingIndex].status = document.getElementById('editBookingStatus').value;
                db.saveData(data);
                loadBookings();
                Swal.fire('Muvaffaqiyatli!', 'Bron yangilandi', 'success');
            }
        }
    });
}

function editSchedule(id) {
    const schedule = db.getSchedules().find(s => s.id === id);
    const routes = db.getRoutes();
    const buses = db.getBuses();
    
    const routesOptions = routes.map(route => 
        `<option value="${route.id}" ${route.id === schedule.routeId ? 'selected' : ''}>
            ${route.fromCity} → ${route.toCity}
        </option>`
    ).join('');
    
    const busesOptions = buses.map(bus => 
        `<option value="${bus.id}" ${bus.id === schedule.busId ? 'selected' : ''}>
            ${bus.busName} (${bus.busNumber})
        </option>`
    ).join('');
    
    Swal.fire({
        title: 'Reysni tahrirlash',
        html: `
            <div class="text-start mb-3">
                <label class="form-label">Yo'nalish</label>
                <select class="form-select mb-2" id="editScheduleRoute">
                    ${routesOptions}
                </select>
                <label class="form-label">Avtobus</label>
                <select class="form-select mb-2" id="editScheduleBus">
                    ${busesOptions}
                </select>
                <label class="form-label">Narx (so'm)</label>
                <input type="number" class="form-control" id="editSchedulePrice" 
                       value="${schedule.price}">
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Saqlash',
        cancelButtonText: 'Bekor qilish'
    }).then((result) => {
        if (result.isConfirmed) {
            const data = db.getData();
            const scheduleIndex = data.schedules.findIndex(s => s.id === id);
            if (scheduleIndex > -1) {
                data.schedules[scheduleIndex].routeId = parseInt(document.getElementById('editScheduleRoute').value);
                data.schedules[scheduleIndex].busId = parseInt(document.getElementById('editScheduleBus').value);
                data.schedules[scheduleIndex].price = parseInt(document.getElementById('editSchedulePrice').value);
                db.saveData(data);
                loadSchedules();
                Swal.fire('Muvaffaqiyatli!', 'Reys yangilandi', 'success');
            }
        }
    });
}

// Delete Functions
function deleteBooking(id) {
    Swal.fire({
        title: 'Bronni o\'chirishni tasdiqlaysizmi?',
        text: 'Bu amalni ortga qaytarib bo\'lmaydi',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ha, o\'chirish',
        cancelButtonText: 'Bekor qilish'
    }).then((result) => {
        if (result.isConfirmed) {
            const data = db.getData();
            data.bookings = data.bookings.filter(b => b.id !== id);
            db.saveData(data);
            loadBookings();
            Swal.fire('O\'chirildi!', 'Bron o\'chirildi', 'success');
        }
    });
}

function deleteSchedule(id) {
    Swal.fire({
        title: 'Reysni o\'chirishni tasdiqlaysizmi?',
        text: 'Bu amalni ortga qaytarib bo\'lmaydi',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ha, o\'chirish',
        cancelButtonText: 'Bekor qilish'
    }).then((result) => {
        if (result.isConfirmed) {
            const data = db.getData();
            data.schedules = data.schedules.filter(s => s.id !== id);
            db.saveData(data);
            loadSchedules();
            Swal.fire('O\'chirildi!', 'Reys o\'chirildi', 'success');
        }
    });
}

function deleteRoute(id) {
    Swal.fire({
        title: 'Yo\'nalishni o\'chirishni tasdiqlaysizmi?',
        text: 'Bu amalni ortga qaytarib bo\'lmaydi',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ha, o\'chirish',
        cancelButtonText: 'Bekor qilish'
    }).then((result) => {
        if (result.isConfirmed) {
            const data = db.getData();
            data.routes = data.routes.filter(r => r.id !== id);
            db.saveData(data);
            loadRoutes();
            Swal.fire('O\'chirildi!', 'Yo\'nalish o\'chirildi', 'success');
        }
    });
}

function deleteBus(id) {
    Swal.fire({
        title: 'Avtobusni o\'chirishni tasdiqlaysizmi?',
        text: 'Bu amalni ortga qaytarib bo\'lmaydi',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ha, o\'chirish',
        cancelButtonText: 'Bekor qilish'
    }).then((result) => {
        if (result.isConfirmed) {
            const data = db.getData();
            data.buses = data.buses.filter(b => b.id !== id);
            db.saveData(data);
            loadBuses();
            Swal.fire('O\'chirildi!', 'Avtobus o\'chirildi', 'success');
        }
    });
}

function deleteUser(id) {
    Swal.fire({
        title: 'Foydalanuvchini o\'chirishni tasdiqlaysizmi?',
        text: 'Bu amalni ortga qaytarib bo\'lmaydi',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ha, o\'chirish',
        cancelButtonText: 'Bekor qilish'
    }).then((result) => {
        if (result.isConfirmed) {
            const data = db.getData();
            data.users = data.users.filter(u => u.id !== id);
            db.saveData(data);
            loadUsers();
            Swal.fire('O\'chirildi!', 'Foydalanuvchi o\'chirildi', 'success');
        }
    });
}

// View Functions
function viewBookingDetails(id) {
    const booking = db.getBookings().find(b => b.id === id);
    const user = db.getData().users.find(u => u.id === booking.userId);
    const schedule = db.getSchedules().find(s => s.id === booking.scheduleId);
    const route = schedule ? db.getRoutes().find(r => r.id === schedule.routeId) : null;
    const bus = schedule ? db.getBuses().find(b => b.id === schedule.busId) : null;
    
    Swal.fire({
        title: `Bilet № ${booking.id}`,
        html: `
            <div class="text-start">
                <p><strong>Yo'lovchi:</strong> ${booking.passengerName}</p>
                <p><strong>Telefon:</strong> ${booking.passengerPhone}</p>
                <p><strong>Yo'nalish:</strong> ${route ? `${route.fromCity} → ${route.toCity}` : 'Noma\'lum'}</p>
                <p><strong>Avtobus:</strong> ${bus ? bus.busName : 'Noma\'lum'}</p>
                <p><strong>O'rin raqami:</strong> ${booking.seatNumber}</p>
                <p><strong>Ketish vaqti:</strong> ${schedule ? new Date(schedule.departureTime).toLocaleString('uz-UZ') : 'Noma\'lum'}</p>
                <p><strong>Narx:</strong> ${booking.totalPrice.toLocaleString()} so'm</p>
                <p><strong>Holati:</strong> <span class="badge ${booking.status === 'confirmed' ? 'bg-success' : 'bg-warning'}">${booking.status}</span></p>
                <p><strong>Bron sanasi:</strong> ${new Date(booking.bookingDate).toLocaleString('uz-UZ')}</p>
            </div>
        `,
        showCloseButton: true,
        showConfirmButton: false,
        width: 600
    });
}

function viewPayment(id) {
    const payment = db.getData().payments.find(p => p.id === id);
    const booking = db.getBookings().find(b => b.id === payment.bookingId);
    
    Swal.fire({
        title: `To'lov № ${payment.id}`,
        html: `
            <div class="text-start">
                <p><strong>Bilet №:</strong> ${payment.bookingId}</p>
                <p><strong>Summa:</strong> ${payment.amount.toLocaleString()} so'm</p>
                <p><strong>To'lov usuli:</strong> ${payment.paymentMethod}</p>
                <p><strong>Holati:</strong> <span class="badge bg-success">${payment.status}</span></p>
                <p><strong>To'lov sanasi:</strong> ${new Date(payment.paymentDate).toLocaleString('uz-UZ')}</p>
                <p><strong>Yo'lovchi:</strong> ${booking ? booking.passengerName : 'Noma\'lum'}</p>
            </div>
        `,
        showCloseButton: true,
        showConfirmButton: false,
        width: 500
    });
}

// Save Settings
function saveSettings() {
    const newPassword = document.getElementById('adminNewPassword').value;
    
    if (newPassword) {
        const data = db.getData();
        data.adminSettings.adminPass = newPassword;
        db.saveData(data);
        Swal.fire('Muvaffaqiyatli!', 'Parol yangilandi', 'success');
        document.getElementById('adminNewPassword').value = '';
    }
}

// Refresh Data
function refreshData() {
    showSection(currentSection);
    Swal.fire('Yangilandi!', 'Ma\'lumotlar yangilandi', 'success');
}

// Admin Logout
function adminLogout() {
    Swal.fire({
        title: 'Chiqishni tasdiqlaysizmi?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Ha, chiqish',
        cancelButtonText: 'Bekor qilish'
    }).then((result) => {
        if (result.isConfirmed) {
            localStorage.removeItem('adminLoggedIn');
            document.getElementById('adminPanel').classList.add('d-none');
            document.getElementById('loginScreen').style.display = 'flex';
            document.getElementById('adminLoginForm').reset();
        }
    });
}
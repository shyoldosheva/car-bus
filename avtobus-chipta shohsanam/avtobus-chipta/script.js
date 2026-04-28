// State Management
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
let selectedSchedule = null;
let selectedSeat = null;
let selectedPaymentMethod = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    updateUserSection();
    setupEventListeners();
    
    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    const travelDateInput = document.getElementById('travelDate');
    if (travelDateInput) {
        travelDateInput.min = today;
        travelDateInput.value = today;
    }
    
    // Load initial schedules
    loadInitialSchedules();
    
    console.log('Database initialized');
    console.log('Total schedules:', db.getSchedules().length);
    console.log('Total routes:', db.getRoutes().length);
    
    // Test: show all cities
    const cities = ['Toshkent', 'Samarqand', 'Buxoro', 'Jizzax', 'Andijon', 'Fargʻona', 'Namangan', 'Qarshi', 'Navoiy', 'Urganch'];
    console.log('Available cities:', cities);
});

// Update User Section
function updateUserSection() {
    const userSection = document.getElementById('userSection');
    if (!userSection) return;
    
    if (currentUser) {
        userSection.innerHTML = `
            <div class="dropdown">
                <button class="btn btn-outline-primary dropdown-toggle d-flex align-items-center" 
                        type="button" data-bs-toggle="dropdown">
                    <i class="fas fa-user-circle me-2"></i>
                    ${currentUser.firstName || currentUser.username || 'Foydalanuvchi'}
                </button>
                <ul class="dropdown-menu">
                    <li>
                        <a class="dropdown-item" href="profile.html">
                            <i class="fas fa-user me-2"></i> Profil
                        </a>
                    </li>
                    <li>
                        <a class="dropdown-item" href="#" onclick="viewMyBookings()">
                            <i class="fas fa-ticket-alt me-2"></i> Mening biletlarim
                        </a>
                    </li>
                    <li><hr class="dropdown-divider"></li>
                    <li>
                        <a class="dropdown-item" href="#" onclick="logout()">
                            <i class="fas fa-sign-out-alt me-2"></i> Chiqish
                        </a>
                    </li>
                </ul>
            </div>
            <a href="admin.html" class="btn btn-warning ms-2">
                <i class="fas fa-user-shield"></i> Admin
            </a>
        `;
    } else {
        userSection.innerHTML = `
            <button class="btn btn-outline-primary me-2" onclick="showLoginModal()">
                <i class="fas fa-sign-in-alt me-2"></i> Kirish
            </button>
            <button class="btn btn-primary" onclick="showRegisterModal()">
                <i class="fas fa-user-plus me-2"></i> Ro'yxatdan o'tish
            </button>
        `;
    }
}

// Setup Event Listeners
function setupEventListeners() {
    // Login Form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleLogin();
        });
    }

    // Register Form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleRegister();
        });
    }
    
    // Search button
    const searchBtn = document.querySelector('button[onclick="searchSchedules()"]');
    if (searchBtn) {
        searchBtn.addEventListener('click', searchSchedules);
    }
}

// Modal Functions
function showLoginModal() {
    const modalElement = document.getElementById('loginModal');
    if (modalElement) {
        const modal = new bootstrap.Modal(modalElement);
        modal.show();
    }
}

function showRegisterModal() {
    const modalElement = document.getElementById('registerModal');
    if (modalElement) {
        const modal = new bootstrap.Modal(modalElement);
        modal.show();
    }
}

// Handle Login
function handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        Swal.fire('Xatolik', 'Iltimos, barcha maydonlarni to\'ldiring', 'error');
        return;
    }

    // Check if admin login
    if (db.verifyAdmin(email, password)) {
        currentUser = {
            id: 'admin',
            firstName: 'Admin',
            role: 'admin',
            email: email
        };
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        updateUserSection();
        
        const loginModal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
        if (loginModal) loginModal.hide();
        
        Swal.fire('Muvaffaqiyatli!', 'Admin sifatida kirdingiz', 'success');
        return;
    }

    // Check regular users
    const user = db.getUserByEmail(email);
    
    if (!user) {
        Swal.fire('Xatolik', 'Foydalanuvchi topilmadi', 'error');
        return;
    }
    
    if (user.password !== password) {
        Swal.fire('Xatolik', 'Parol noto\'g\'ri', 'error');
        return;
    }

    currentUser = user;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    updateUserSection();
    
    const loginModal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
    if (loginModal) loginModal.hide();
    
    Swal.fire('Muvaffaqiyatli!', 'Tizimga kirdingiz', 'success');
    
    document.getElementById('loginForm').reset();
}

// DOM yuklanganda telefon input validatsiyasini o'rnatish
document.addEventListener('DOMContentLoaded', function() {
    // Telefon input elementini olish
    const phoneInput = document.getElementById('regPhone');
    
    if (phoneInput) {
        // Placeholder o'rnatish (9 ta raqam)
        phoneInput.placeholder = "901234567";
        
        // Maksimum 9 ta belgi
        phoneInput.maxLength = 9;
        
        // Faqat raqam kiritishni ta'minlash
        phoneInput.addEventListener('input', function(e) {
            let value = this.value;
            
            // Barcha raqam bo'lmagan belgilarni olib tashlash
            value = value.replace(/\D/g, '');
            
            // 9 tadan ortiq bo'lsa, kesib olish
            if (value.length > 9) {
                value = value.substring(0, 9);
            }
            
            // Yangi qiymatni o'rnatish
            this.value = value;
        });
        
        // Keydown event - oldindan to'xtatish
        phoneInput.addEventListener('keydown', function(e) {
            // Ruxsat berilgan tugmalar
            const allowedKeys = [
                '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
                'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 
                'Tab', 'Home', 'End', 'Enter'
            ];
            
            // Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X ga ruxsat berish (nusxa olish uchun)
            if (e.ctrlKey && ['a', 'c', 'v', 'x'].includes(e.key.toLowerCase())) {
                return;
            }
            
            // Agar tugma ruxsat berilganlar ro'yxatida bo'lmasa, to'xtatish
            if (!allowedKeys.includes(e.key)) {
                e.preventDefault();
            }
        });
        
        // Paste (yopishtirish) event - faqat raqamlarni qabul qilish
        phoneInput.addEventListener('paste', function(e) {
            e.preventDefault();
            
            // Clipboard'dan matn olish
            const pastedText = (e.clipboardData || window.clipboardData).getData('text');
            
            // Faqat raqamlarni ajratib olish
            const numbersOnly = pastedText.replace(/\D/g, '');
            
            // Hozirgi qiymat va yopishtirilgan raqamlarni birlashtirish
            let newValue = this.value + numbersOnly;
            
            // 9 tadan ortiq bo'lmasligini ta'minlash
            if (newValue.length > 9) {
                newValue = newValue.substring(0, 9);
            }
            
            // Yangi qiymatni o'rnatish
            this.value = newValue;
            
            // Cursor'ni oxiriga o'tkazish
            this.setSelectionRange(this.value.length, this.value.length);
        });
        
        // Drag and drop event'larini bloklash
        phoneInput.addEventListener('dragstart', function(e) {
            e.preventDefault();
        });
        
        phoneInput.addEventListener('drop', function(e) {
            e.preventDefault();
        });
    }
    
    // Email placeholder o'rnatish
    const emailInput = document.getElementById('regEmail');
    if (emailInput) {
        emailInput.placeholder = "misol@email.com";
    }
    
    // Form submit event'ini bog'lash
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleRegister();
        });
    }
});

// Asosiy Handle Register funksiyasi
function handleRegister() {
    // Barcha maydonlarni trim() bilan olish
    const firstName = document.getElementById('regFirstName').value;
    const lastName = document.getElementById('regLastName').value;
    const email = document.getElementById('regEmail').value;
    const phone = document.getElementById('regPhone').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;

    console.log("Form values:", {firstName, lastName, email, phone, password, confirmPassword}); // Debug uchun

    // To'g'ri validatsiya - faqat bo'sh string'ni tekshirish
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !phone.trim() || !password || !confirmPassword) {
        Swal.fire({
            title: 'Xatolik',
            text: 'Iltimos, barcha maydonlarni to\'ldiring',
            icon: 'error',
            confirmButtonText: 'OK'
        });
        return;
    }

    // Ism validatsiyasi (trim qilingan holda)
    if (firstName.trim().length < 2) {
        Swal.fire({
            title: 'Xatolik',
            text: 'Ism kamida 2 ta belgidan iborat bo\'lishi kerak',
            icon: 'error',
            confirmButtonText: 'OK'
        });
        document.getElementById('regFirstName').focus();
        return;
    }

    // Familiya validatsiyasi (trim qilingan holda)
    if (lastName.trim().length < 2) {
        Swal.fire({
            title: 'Xatolik', 
            text: 'Familiya kamida 2 ta belgidan iborat bo\'lishi kerak',
            icon: 'error',
            confirmButtonText: 'OK'
        });
        document.getElementById('regLastName').focus();
        return;
    }

    // Email validatsiyasi (trim qilingan holda)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
        Swal.fire({
            title: 'Xatolik',
            text: 'Iltimos, to\'g\'ri email manzilini kiriting',
            icon: 'error',
            confirmButtonText: 'OK'
        });
        document.getElementById('regEmail').focus();
        return;
    }

    // Telefon raqami validatsiyasi (9 ta raqam)
    const phoneRegex = /^\d{9}$/;
    if (!phoneRegex.test(phone.trim())) {
        Swal.fire({
            title: 'Xatolik',
            text: 'Telefon raqami faqat 9 ta raqamdan iborat bo\'lishi kerak (masalan: 901234567)',
            icon: 'error',
            confirmButtonText: 'Tushunarli'
        });
        document.getElementById('regPhone').focus();
        return;
    }

    // Telefon raqami boshi tekshiruvi (O'zbekiston raqamlari uchun)
    const trimmedPhone = phone.trim();
    if (!trimmedPhone.startsWith('9') && !trimmedPhone.startsWith('8')) {
        Swal.fire({
            title: 'Xatolik',
            text: 'Telefon raqami 9 yoki 8 bilan boshlanishi kerak (masalan: 901234567)',
            icon: 'error',
            confirmButtonText: 'Tushunarli'
        });
        document.getElementById('regPhone').focus();
        return;
    }

    // Parol uzunligi validatsiyasi
    if (password.length < 6) {
        Swal.fire({
            title: 'Xatolik',
            text: 'Parol kamida 6 ta belgidan iborat bo\'lishi kerak',
            icon: 'error',
            confirmButtonText: 'OK'
        });
        document.getElementById('regPassword').focus();
        return;
    }

    // Parollar mosligi validatsiyasi
    if (password !== confirmPassword) {
        Swal.fire({
            title: 'Xatolik',
            text: 'Parollar mos emas',
            icon: 'error',
            confirmButtonText: 'OK'
        });
        document.getElementById('regConfirmPassword').focus();
        return;
    }

    // Email allaqachon mavjudligini tekshirish
    if (typeof db !== 'undefined' && db.getUserByEmail) {
        const existingEmail = db.getUserByEmail(email.trim());
        if (existingEmail) {
            Swal.fire({
                title: 'Xatolik',
                text: 'Bu email allaqachon ro\'yxatdan o\'tgan',
                icon: 'error',
                confirmButtonText: 'OK'
            });
            document.getElementById('regEmail').focus();
            return;
        }
    }

    // Telefon raqami allaqachon mavjudligini tekshirish
    if (typeof db !== 'undefined' && db.getUserByPhone) {
        const existingPhone = db.getUserByPhone(phone.trim());
        if (existingPhone) {
            Swal.fire({
                title: 'Xatolik',
                text: 'Bu telefon raqami allaqachon ro\'yxatdan o\'tgan',
                icon: 'error',
                confirmButtonText: 'OK'
            });
            document.getElementById('regPhone').focus();
            return;
        }
    }

    // Yangi foydalanuvchi obyektini yaratish
    const user = {
        id: Date.now(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password: password,
        username: email.trim().split('@')[0],
        createdAt: new Date().toISOString(),
        isActive: true
    };

    try {
        console.log("Creating user:", user); // Debug uchun

        // Foydalanuvchini yaratish
        let newUser;
        if (typeof db !== 'undefined' && db.createUser) {
            newUser = db.createUser(user);
        } else {
            newUser = user;
            // Agar db yo'q bo'lsa, localStorage'ga saqlash
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            users.push(user);
            localStorage.setItem('users', JSON.stringify(users));
        }
        
        // Joriy foydalanuvchini saqlash
        currentUser = newUser;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        // UI ni yangilash
        if (typeof updateUserSection === 'function') {
            updateUserSection();
        } else {
            // Agar updateUserSection funksiyasi yo'q bo'lsa, oddiy xabar
            console.log("User registered:", newUser);
            
            // Modalni yopish
            const registerModal = bootstrap.Modal.getInstance(document.getElementById('registerModal'));
            if (registerModal) {
                registerModal.hide();
            }
        }
        
        // Modalni yopish
        const registerModalElement = document.getElementById('registerModal');
        if (registerModalElement) {
            const registerModal = bootstrap.Modal.getInstance(registerModalElement);
            if (registerModal) {
                registerModal.hide();
            }
        }
        
        // Muvaffaqiyat xabari
        Swal.fire({
            title: 'Tabriklaymiz!',
            text: 'Ro\'yxatdan muvaffaqiyatli o\'tdingiz',
            icon: 'success',
            confirmButtonText: 'OK'
        }).then(() => {
            // Formani tozalash
            const registerForm = document.getElementById('registerForm');
            if (registerForm) {
                registerForm.reset();
            }
            
            // Sahifani yangilash (agar kerak bo'lsa)
            // location.reload(); // Agar sahifani yangilash kerak bo'lsa
        });
        
    } catch (error) {
        console.error("Registration error:", error);
        Swal.fire({
            title: 'Xatolik',
            text: 'Ro\'yxatdan o\'tishda xatolik yuz berdi',
            icon: 'error',
            confirmButtonText: 'OK'
        });
    }
}

// Qo'shimcha: Agar sizning db obyektingizda getUserByPhone funksiyasi yo'q bo'lsa
// Bu funksiyani qo'shib qo'ying
if (typeof db !== 'undefined' && !db.getUserByPhone) {
    db.getUserByPhone = function(phone) {
        const users = db.getAllUsers ? db.getAllUsers() : [];
        return users.find(user => user.phone === phone);
    };
}

// Qo'shimcha: Formani to'g'ri ishlashini tekshirish uchun test funksiya
function testRegistration() {
    // Test ma'lumotlari
    document.getElementById('regFirstName').value = "Test";
    document.getElementById('regLastName').value = "User";
    document.getElementById('regEmail').value = "test@example.com";
    document.getElementById('regPhone').value = "901234567";
    document.getElementById('regPassword').value = "password123";
    document.getElementById('regConfirmPassword').value = "password123";
    
    // Formani yuborish
    handleRegister();
}

// Konsolda test qilish uchun:
// testRegistration();

// Load Initial Schedules
function loadInitialSchedules() {
    const fromCitySelect = document.getElementById('fromCity');
    const toCitySelect = document.getElementById('toCity');
    
    // Populate city dropdowns
    if (fromCitySelect && toCitySelect) {
        const cities = [
            'Toshkent', 'Samarqand', 'Buxoro', 'Jizzax', 'Andijon',
            'Fargʻona', 'Namangan', 'Qarshi', 'Navoiy', 'Urganch',
            'Nukus', 'Termiz', 'Xorazm', 'Guliston', 'Margʻilon'
        ];
        
        // Clear existing options
        fromCitySelect.innerHTML = '<option value="">Shaharni tanlang</option>';
        toCitySelect.innerHTML = '<option value="">Shaharni tanlang</option>';
        
        cities.forEach(city => {
            const option1 = new Option(city, city);
            const option2 = new Option(city, city);
            fromCitySelect.add(option1);
            toCitySelect.add(option2);
        });
        
        // Set default values
        fromCitySelect.value = 'Toshkent';
        toCitySelect.value = 'Samarqand';
    }
    
    // Load popular schedules
    loadPopularSchedules();
}

// Load popular schedules
function loadPopularSchedules() {
    const popularRoutes = [
        ['Toshkent', 'Samarqand'],
        ['Toshkent', 'Buxoro'],
        ['Samarqand', 'Buxoro'],
        ['Toshkent', 'Andijon']
    ];
    
    let allSchedules = [];
    
    popularRoutes.forEach(([from, to]) => {
        const schedules = db.getSchedulesByCities(from, to);
        allSchedules = [...allSchedules, ...schedules];
    });
    
    // Take only 6 schedules
    allSchedules = allSchedules.slice(0, 6);
    
    displaySchedules(allSchedules);
}

// Search Schedules - MUHIM: Bu funksiya tuzatilgan
function searchSchedules() {
    const fromCity = document.getElementById('fromCity')?.value;
    const toCity = document.getElementById('toCity')?.value;
    const travelDate = document.getElementById('travelDate')?.value;
    
    console.log('Searching with params:', { fromCity, toCity, travelDate });
    
    if (!fromCity || !toCity) {
        Swal.fire('Diqqat', 'Iltimos, yo\'nalishni tanlang', 'warning');
        return;
    }
    
    if (fromCity === toCity) {
        Swal.fire('Diqqat', 'Qayerdan va qayerga bir xil shaharni tanlamang', 'warning');
        return;
    }
    
    // Show loading
    const container = document.getElementById('schedulesList');
    if (container) {
        container.innerHTML = `
            <div class="col-12 text-center">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Yuklanmoqda...</span>
                </div>
                <p class="mt-2">Reyslar qidirilmoqda...</p>
            </div>
        `;
    }
    
    // Get schedules from database
    const schedules = db.getSchedulesByCities(fromCity, toCity, travelDate);
    console.log(`Found ${schedules.length} schedules for ${fromCity} -> ${toCity}`);
    
    // If no schedules found, show message
    if (schedules.length === 0) {
        displayNoSchedulesMessage(fromCity, toCity);
        return;
    }
    
    // Display schedules
    displaySchedules(schedules);
}

// Display No Schedules Message
function displayNoSchedulesMessage(fromCity, toCity) {
    const container = document.getElementById('schedulesList');
    if (!container) return;
    
    container.innerHTML = `
        <div class="col-12">
            <div class="alert alert-warning text-center animate__animated animate__fadeIn">
                <i class="fas fa-exclamation-triangle me-2"></i>
                <h5>Kechirasiz, ${fromCity} - ${toCity} yo'nalishida reys topilmadi</h5>
                <p class="mb-3">Quyidagi variantlarni sinab ko'ring:</p>
                <div class="row mt-3">
                    <div class="col-md-6 mb-2">
                        <button class="btn btn-outline-primary w-100" onclick="tryOtherDate('${fromCity}', '${toCity}')">
                            <i class="fas fa-calendar-alt me-2"></i> Boshqa sana
                        </button>
                    </div>
                    <div class="col-md-6 mb-2">
                        <button class="btn btn-outline-success w-100" onclick="showAllRoutesFrom('${fromCity}')">
                            <i class="fas fa-route me-2"></i> ${fromCity} dan boshqa yo'nalishlar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Try other date
function tryOtherDate(fromCity, toCity) {
    // Set date to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    document.getElementById('travelDate').value = tomorrowStr;
    document.getElementById('fromCity').value = fromCity;
    document.getElementById('toCity').value = toCity;
    
    searchSchedules();
}

// Show all routes from a city
function showAllRoutesFrom(city) {
    const routes = db.getAllRoutesFromCity(city);
    const allSchedules = db.getSchedules();
    
    // Get schedules for all routes from this city
    let schedules = [];
    routes.forEach(route => {
        const routeSchedules = allSchedules.filter(schedule => 
            schedule.routeId === route.id && schedule.availableSeats.length > 0
        );
        
        routeSchedules.forEach(schedule => {
            schedules.push({
                ...schedule,
                routeInfo: route
            });
        });
    });
    
    // Sort by departure time and limit to 12
    schedules.sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));
    schedules = schedules.slice(0, 12);
    
    if (schedules.length === 0) {
        Swal.fire('Kechirasiz', `${city} dan hozircha reyslar mavjud emas`, 'info');
        return;
    }
    
    // Display with special header
    const container = document.getElementById('schedulesList');
    if (!container) return;
    
    let html = `
        <div class="col-12 mb-4">
            <div class="alert alert-info">
                <h4><i class="fas fa-bus me-2"></i> ${city} dan barcha reyslar</h4>
                <p class="mb-0">${schedules.length} ta reys topildi</p>
            </div>
        </div>
    `;
    
    schedules.forEach(schedule => {
        const route = schedule.routeInfo || db.getRouteById(schedule.routeId);
        const bus = db.getBusById(schedule.busId);
        
        if (!route || !bus) return '';
        
        const departureTime = new Date(schedule.departureTime);
        const arrivalTime = new Date(schedule.arrivalTime);
        const duration = Math.round((arrivalTime - departureTime) / (1000 * 60 * 60));
        
        // Format dates
        const dateStr = departureTime.toLocaleDateString('uz-UZ', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
        
        const timeStr = departureTime.toLocaleTimeString('uz-UZ', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const arrivalStr = arrivalTime.toLocaleTimeString('uz-UZ', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        html += `
            <div class="col-lg-6 mb-4">
                <div class="schedule-card animate__animated animate__fadeInUp">
                    <div class="row align-items-center">
                        <div class="col-8">
                            <div class="d-flex align-items-center mb-2">
                                <span class="bus-badge">${bus.busName}</span>
                                <span class="badge bg-success ms-2">
                                    <i class="fas fa-chair me-1"></i>
                                    ${schedule.availableSeats.length}
                                </span>
                            </div>
                            <h5 class="mb-1 text-primary">${route.fromCity} → ${route.toCity}</h5>
                            <p class="text-muted mb-2">
                                <i class="fas fa-calendar me-1"></i> ${dateStr}
                                <i class="fas fa-clock ms-2 me-1"></i> ${timeStr} - ${arrivalStr}
                                <span class="ms-2">(${duration} soat)</span>
                            </p>
                            <p class="mb-0">
                                <i class="fas fa-bus me-1"></i> ${bus.busNumber}
                                <span class="ms-2 badge bg-info">${bus.busType}</span>
                            </p>
                        </div>
                        <div class="col-4 text-end">
                            <div class="price-tag mb-2">${schedule.price.toLocaleString('uz-UZ')} so'm</div>
                            <button class="btn btn-primary btn-sm w-100" 
                                    onclick="bookSchedule(${schedule.id})">
                                <i class="fas fa-ticket-alt me-1"></i> Bron qilish
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Display Schedules
function displaySchedules(schedules) {
    const container = document.getElementById('schedulesList');
    if (!container) return;
    
    if (!schedules || schedules.length === 0) {
        container.innerHTML = `
            <div class="col-12">
                <div class="alert alert-info text-center">
                    <i class="fas fa-info-circle me-2"></i>
                    Hozircha reyslar mavjud emas
                </div>
            </div>
        `;
        return;
    }
    
    // Sort by departure time
    schedules.sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));
    
    let html = '';
    
    schedules.forEach(schedule => {
        const route = schedule.routeInfo || db.getRouteById(schedule.routeId);
        const bus = db.getBusById(schedule.busId);
        
        if (!route || !bus) return;
        
        const departureTime = new Date(schedule.departureTime);
        const arrivalTime = new Date(schedule.arrivalTime);
        const duration = Math.round((arrivalTime - departureTime) / (1000 * 60 * 60));
        
        // Format dates
        const dateStr = departureTime.toLocaleDateString('uz-UZ', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
        
        const timeStr = departureTime.toLocaleTimeString('uz-UZ', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const arrivalStr = arrivalTime.toLocaleTimeString('uz-UZ', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        html += `
            <div class="col-lg-6 mb-4">
                <div class="schedule-card animate__animated animate__fadeInUp">
                    <div class="row align-items-center">
                        <div class="col-8">
                            <div class="d-flex align-items-center mb-2">
                                <span class="bus-badge">${bus.busName}</span>
                                <span class="badge bg-success ms-2">
                                    <i class="fas fa-chair me-1"></i>
                                    ${schedule.availableSeats.length}
                                </span>
                            </div>
                            <h5 class="mb-1 text-primary">${route.fromCity} → ${route.toCity}</h5>
                            <p class="text-muted mb-2">
                                <i class="fas fa-calendar me-1"></i> ${dateStr}
                                <i class="fas fa-clock ms-2 me-1"></i> ${timeStr} - ${arrivalStr}
                                <span class="ms-2">(${duration} soat)</span>
                            </p>
                            <p class="mb-0">
                                <i class="fas fa-bus me-1"></i> ${bus.busNumber}
                                <span class="ms-2 badge bg-info">${bus.busType}</span>
                            </p>
                        </div>
                        <div class="col-4 text-end">
                            <div class="price-tag mb-2">${schedule.price.toLocaleString('uz-UZ')} so'm</div>
                            <button class="btn btn-primary btn-sm w-100" 
                                    onclick="bookSchedule(${schedule.id})">
                                <i class="fas fa-ticket-alt me-1"></i> Bron qilish
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Book Schedule
function bookSchedule(scheduleId) {
    console.log('Booking schedule:', scheduleId);
    
    if (!currentUser) {
        Swal.fire({
            title: 'Hisobingizga kiring',
            text: 'Bron qilish uchun tizimga kiring yoki ro\'yxatdan o\'ting',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Kirish',
            cancelButtonText: 'Royxatdan otish',
            confirmButtonColor: '#4361ee',
            cancelButtonColor: '#6c757d'
        }).then((result) => {
            if (result.isConfirmed) {
                showLoginModal();
            } else if (result.dismiss === Swal.DismissReason.cancel) {
                showRegisterModal();
            }
        });
        return;
    }
    
    const schedule = db.getScheduleById(scheduleId);
    if (!schedule) {
        Swal.fire('Xatolik', 'Reys topilmadi', 'error');
        return;
    }
    
    if (schedule.availableSeats.length === 0) {
        Swal.fire('Kechirasiz', 'Bu reysda bo\'sh o\'rin qolmagan', 'error');
        return;
    }
    
    const route = db.getRouteById(schedule.routeId);
    const bus = db.getBusById(schedule.busId);
    
    if (!route || !bus) {
        Swal.fire('Xatolik', 'Reys ma\'lumotlari topilmadi', 'error');
        return;
    }
    
    showBookingModal(schedule, route, bus);
}

// Show Booking Modal
function showBookingModal(schedule, route, bus) {
    selectedSchedule = schedule;
    selectedSeat = null;
    
    const modalBody = document.getElementById('bookingModalBody');
    if (!modalBody) return;
    
    modalBody.innerHTML = `
        <div class="booking-modal-content">
            <div class="row">
                <div class="col-md-6">
                    <div class="booking-info-card p-3 mb-3">
                        <h6><i class="fas fa-info-circle me-2"></i>Reys ma'lumotlari:</h6>
                        <div class="booking-details">
                            <p><i class="fas fa-route text-primary me-2"></i> <strong>${route.fromCity} → ${route.toCity}</strong></p>
                            <p><i class="fas fa-bus text-primary me-2"></i> ${bus.busName} (${bus.busType})</p>
                            <p><i class="fas fa-calendar text-primary me-2"></i> ${new Date(schedule.departureTime).toLocaleDateString('uz-UZ')}</p>
                            <p><i class="fas fa-clock text-primary me-2"></i> ${new Date(schedule.departureTime).toLocaleTimeString('uz-UZ', {hour: '2-digit', minute:'2-digit'})}</p>
                            <p><i class="fas fa-money-bill-wave text-primary me-2"></i> ${schedule.price.toLocaleString('uz-UZ')} so'm</p>
                            <p><i class="fas fa-users text-primary me-2"></i> ${schedule.availableSeats.length} ta bo'sh o'rin</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="mb-3">
                        <label class="form-label"><i class="fas fa-user me-2"></i>Yo'lovchi ismi</label>
                        <input type="text" class="form-control" id="passengerName" 
                               value="${currentUser.firstName} ${currentUser.lastName}" required>
                    </div>
                    <div class="mb-3">
                        <label class="form-label"><i class="fas fa-phone me-2"></i>Telefon raqam</label>
                        <input type="tel" class="form-control" id="passengerPhone" 
                               value="${currentUser.phone || ''}" required>
                    </div>
                    <div class="mb-3">
                        <label class="form-label"><i class="fas fa-chair me-2"></i>O'rin tanlash</label>
                        <div class="seat-selection">
                            <div class="seat-grid" id="seatSelection"></div>
                            <div class="seat-legend mt-2">
                                <span class="me-3"><span class="seat-legend-box available"></span> Bo'sh</span>
                                <span class="me-3"><span class="seat-legend-box selected"></span> Tanlangan</span>
                                <span><span class="seat-legend-box booked"></span> Band</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="text-center mt-4 pt-3 border-top">
                <button class="btn btn-primary btn-lg px-5" onclick="proceedToPayment()" id="proceedToPaymentBtn">
                    <i class="fas fa-credit-card me-2"></i> To'lovga o'tish
                </button>
            </div>
        </div>
    `;
    
    // Generate seat selection
    generateSeatSelection(schedule);
    
    const modal = new bootstrap.Modal(document.getElementById('bookingModal'));
    modal.show();
}

// Generate Seat Selection
function generateSeatSelection(schedule) {
    const container = document.getElementById('seatSelection');
    if (!container) return;
    
    let html = '';
    const seatsPerRow = 4;
    const totalRows = Math.ceil(schedule.totalSeats / seatsPerRow);
    
    for (let row = 0; row < totalRows; row++) {
        for (let col = 0; col < seatsPerRow; col++) {
            const seatNumber = row * seatsPerRow + col + 1;
            if (seatNumber > schedule.totalSeats) break;
            
            const isAvailable = schedule.availableSeats.includes(seatNumber);
            const seatClass = isAvailable ? 'available' : 'booked';
            
            html += `
                <div class="seat ${seatClass}" 
                     data-seat="${seatNumber}"
                     onclick="${isAvailable ? `selectSeat(${seatNumber}, true)` : ''}">
                    ${seatNumber}
                </div>
            `;
        }
        if (row < totalRows - 1) html += '<br>';
    }
    
    container.innerHTML = html;
}

// Select Seat
function selectSeat(seatNumber, isAvailable) {
    if (!isAvailable) {
        Swal.fire('Diqqat', 'Bu o\'rin band', 'warning');
        return;
    }
    
    // Remove selected class from all seats
    document.querySelectorAll('.seat').forEach(seat => {
        seat.classList.remove('selected');
    });
    
    // Add selected class to clicked seat
    const seatElement = document.querySelector(`.seat[data-seat="${seatNumber}"]`);
    if (seatElement) {
        seatElement.classList.add('selected');
        selectedSeat = seatNumber;
        
        // Enable payment button
        const paymentBtn = document.getElementById('proceedToPaymentBtn');
        if (paymentBtn) {
            paymentBtn.disabled = false;
        }
    }
}

// Proceed to Payment
function proceedToPayment() {
    if (!selectedSeat) {
        Swal.fire('Diqqat', 'Iltimos, o\'rin tanlang', 'warning');
        return;
    }
    
    const passengerName = document.getElementById('passengerName').value;
    const passengerPhone = document.getElementById('passengerPhone').value;
    
    if (!passengerName.trim() || !passengerPhone.trim()) {
        Swal.fire('Diqqat', 'Iltimos, barcha maydonlarni to\'ldiring', 'warning');
        return;
    }
    
    // Store passenger info temporarily
    sessionStorage.setItem('tempPassengerName', passengerName);
    sessionStorage.setItem('tempPassengerPhone', passengerPhone);
    
    showPaymentModal();
}

// Show Payment Modal
function showPaymentModal() {
    const passengerName = sessionStorage.getItem('tempPassengerName') || '';
    const passengerPhone = sessionStorage.getItem('tempPassengerPhone') || '';
    
    const modalBody = document.getElementById('paymentModalBody');
    if (!modalBody) return;
    
    const schedule = selectedSchedule;
    const route = db.getRouteById(schedule.routeId);
    
    modalBody.innerHTML = `
        <div class="payment-modal-content">
            <div class="text-center mb-4">
                <h5><i class="fas fa-money-bill-wave me-2"></i>To'lov summasi</h5>
                <h2 class="text-primary">${schedule.price.toLocaleString('uz-UZ')} so'm</h2>
            </div>
            
            <div class="mb-4">
                <div class="payment-info p-3 bg-light rounded mb-3">
                    <p class="mb-1"><strong>Yo'nalish:</strong> ${route.fromCity} → ${route.toCity}</p>
                    <p class="mb-1"><strong>Yo'lovchi:</strong> ${passengerName}</p>
                    <p class="mb-0"><strong>Telefon:</strong> ${passengerPhone}</p>
                </div>
                
                <label class="form-label mb-3"><i class="fas fa-credit-card me-2"></i>To'lov usulini tanlang</label>
                <div class="row g-3 payment-methods">
                    <div class="col-6">
                        <div class="payment-method-card" data-method="click" onclick="selectPaymentMethod('click')">
                            <div class="payment-icon">
                                <i class="fas fa-mobile-alt fa-2x"></i>
                            </div>
                            <p class="mb-0 mt-2">Click</p>
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="payment-method-card" data-method="payme" onclick="selectPaymentMethod('payme')">
                            <div class="payment-icon">
                                <i class="fas fa-wallet fa-2x"></i>
                            </div>
                            <p class="mb-0 mt-2">Payme</p>
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="payment-method-card" data-method="card" onclick="selectPaymentMethod('card')">
                            <div class="payment-icon">
                                <i class="fas fa-credit-card fa-2x"></i>
                            </div>
                            <p class="mb-0 mt-2">Bank kartasi</p>
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="payment-method-card" data-method="cash" onclick="selectPaymentMethod('cash')">
                            <div class="payment-icon">
                                <i class="fas fa-money-bill-wave fa-2x"></i>
                            </div>
                            <p class="mb-0 mt-2">Naqd pul</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="d-grid gap-2">
                <button class="btn btn-success btn-lg" onclick="processPayment()" id="confirmPaymentBtn">
                    <i class="fas fa-check-circle me-2"></i> To'lovni tasdiqlash
                </button>
                <button class="btn btn-outline-secondary" onclick="goBackToBooking()">
                    <i class="fas fa-arrow-left me-2"></i> Orqaga
                </button>
            </div>
        </div>
    `;
    
    // Close booking modal
    const bookingModal = bootstrap.Modal.getInstance(document.getElementById('bookingModal'));
    if (bookingModal) bookingModal.hide();
    
    // Show payment modal
    const paymentModal = new bootstrap.Modal(document.getElementById('paymentModal'));
    paymentModal.show();
}

// Select Payment Method
function selectPaymentMethod(method) {
    // Remove selected class from all payment methods
    document.querySelectorAll('.payment-method-card').forEach(card => {
        card.classList.remove('selected');
        card.style.borderColor = '#dee2e6';
        card.style.backgroundColor = 'white';
    });
    
    // Add selected class to clicked card
    const selectedCard = document.querySelector(`.payment-method-card[data-method="${method}"]`);
    if (selectedCard) {
        selectedCard.classList.add('selected');
        selectedCard.style.borderColor = '#4361ee';
        selectedCard.style.backgroundColor = 'rgba(67, 97, 238, 0.05)';
        selectedPaymentMethod = method;
        
        // Enable confirm button
        const confirmBtn = document.getElementById('confirmPaymentBtn');
        if (confirmBtn) {
            confirmBtn.disabled = false;
        }
    }
}

// Process Payment
function processPayment() {
    if (!selectedPaymentMethod) {
        Swal.fire('Diqqat', 'Iltimos, to\'lov usulini tanlang', 'warning');
        return;
    }
    
    const passengerName = sessionStorage.getItem('tempPassengerName');
    const passengerPhone = sessionStorage.getItem('tempPassengerPhone');
    
    if (!passengerName || !passengerPhone) {
        Swal.fire('Xatolik', 'Ma\'lumotlar topilmadi', 'error');
        return;
    }
    
    // Show loading
    Swal.fire({
        title: 'To\'lov amalga oshirilmoqda...',
        text: 'Iltimos, kuting',
        allowOutsideClick: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });
    
    // Simulate payment processing
    setTimeout(() => {
        try {
            // Create booking
            const booking = {
                userId: currentUser.id,
                scheduleId: selectedSchedule.id,
                seatNumber: selectedSeat,
                passengerName: passengerName,
                passengerPhone: passengerPhone,
                totalPrice: selectedSchedule.price,
                status: 'confirmed',
                paymentStatus: 'completed'
            };
            
            console.log('Creating booking:', booking);
            const newBooking = db.createBooking(booking);
            console.log('Booking created:', newBooking);
            
            // Create payment record
            const payment = {
                bookingId: newBooking.id,
                amount: selectedSchedule.price,
                paymentMethod: selectedPaymentMethod,
                status: 'completed'
            };
            
            console.log('Creating payment:', payment);
            db.createPayment(payment);
            console.log('Payment created');
            
            // Close payment modal
            const paymentModal = bootstrap.Modal.getInstance(document.getElementById('paymentModal'));
            if (paymentModal) paymentModal.hide();
            
            // Show success message
            Swal.fire({
                title: 'Tabriklaymiz! 🎉',
                html: `
                    <div class="text-center">
                        <i class="fas fa-check-circle fa-3x text-success mb-3"></i>
                        <h4>To'lov muvaffaqiyatli amalga oshirildi!</h4>
                        <div class="alert alert-success mt-3 text-start">
                            <p><strong>Bilet raqami:</strong> ${newBooking.id}</p>
                            <p><strong>O'rin raqami:</strong> ${selectedSeat}</p>
                            <p><strong>To'lov usuli:</strong> ${selectedPaymentMethod}</p>
                            <p><strong>To'langan summa:</strong> ${selectedSchedule.price.toLocaleString('uz-UZ')} so'm</p>
                        </div>
                        <p class="mt-3">Bilet ma'lumotlari "Mening biletlarim" bo'limida saqlanadi.</p>
                    </div>
                `,
                icon: 'success',
                confirmButtonText: 'Tushunarli',
                confirmButtonColor: '#4361ee',
                width: 600
            }).then(() => {
                // Cleanup
                sessionStorage.removeItem('tempPassengerName');
                sessionStorage.removeItem('tempPassengerPhone');
                
                selectedSchedule = null;
                selectedSeat = null;
                selectedPaymentMethod = null;
                
                // Refresh schedules
                searchSchedules();
            });
            
        } catch (error) {
            console.error('Error in payment process:', error);
            Swal.fire('Xatolik', 'To\'lov jarayonida xatolik yuz berdi: ' + error.message, 'error');
        }
    }, 2000);
}

// View My Bookings
function viewMyBookings() {
    if (!currentUser) {
        showLoginModal();
        return;
    }
    
    const bookings = db.getBookingsByUserId(currentUser.id);
    const schedules = db.getSchedules();
    const routes = db.getRoutes();
    
    if (bookings.length === 0) {
        Swal.fire({
            title: 'Mening biletlarim',
            html: `
                <div class="text-center py-4">
                    <i class="fas fa-ticket-alt fa-3x text-muted mb-3"></i>
                    <h5>Hali sizda bronlar mavjud emas</h5>
                    <p class="text-muted">Avval bilet bron qiling</p>
                </div>
            `,
            showConfirmButton: false,
            showCloseButton: true
        });
        return;
    }
    
    let html = '<div class="table-responsive"><table class="table table-hover">';
    html += `
        <thead class="table-light">
            <tr>
                <th>Bilet №</th>
                <th>Yo'nalish</th>
                <th>Sana</th>
                <th>O'rin</th>
                <th>Summa</th>
                <th>Holati</th>
                <th>Harakat</th>
            </tr>
        </thead>
        <tbody>
    `;
    
    bookings.forEach(booking => {
        const schedule = schedules.find(s => s.id === booking.scheduleId);
        const route = schedule ? routes.find(r => r.id === schedule.routeId) : null;
        
        html += `
            <tr>
                <td>${booking.id}</td>
                <td>${route ? `${route.fromCity} → ${route.toCity}` : 'Noma\'lum'}</td>
                <td>${schedule ? new Date(schedule.departureTime).toLocaleDateString('uz-UZ') : 'Noma\'lum'}</td>
                <td>${booking.seatNumber}</td>
                <td>${booking.totalPrice.toLocaleString('uz-UZ')} so'm</td>
                <td>
                    <span class="badge ${booking.status === 'confirmed' ? 'bg-success' : 'bg-warning'}">
                        ${booking.status}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewTicket(${booking.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table></div>';
    
    Swal.fire({
        title: 'Mening biletlarim',
        html: html,
        width: 900,
        showCloseButton: true,
        showConfirmButton: false
    });
}

// Logout
function logout() {
    Swal.fire({
        title: 'Chiqishni tasdiqlaysizmi?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Ha, chiqish',
        cancelButtonText: 'Bekor qilish',
        confirmButtonColor: '#4361ee',
        cancelButtonColor: '#6c757d'
    }).then((result) => {
        if (result.isConfirmed) {
            currentUser = null;
            localStorage.removeItem('currentUser');
            sessionStorage.clear();
            updateUserSection();
            Swal.fire('Muvaffaqiyatli', 'Tizimdan chiqdingiz', 'success');
        }
    });
}

// Test function
window.testSearch = function() {
    const testCases = [
        ['Toshkent', 'Samarqand'],
        ['Toshkent', 'Buxoro'],
        ['Samarqand', 'Buxoro'],
        ['Andijon', 'Fargʻona'],
        ['Namangan', 'Andijon'],
        ['Qarshi', 'Termiz'],
        ['Navoiy', 'Buxoro'],
        ['Urganch', 'Nukus']
    ];
    
    testCases.forEach(([from, to]) => {
        const routes = db.getRoutesByCities(from, to);
        const schedules = db.getSchedulesByCities(from, to);
        console.log(`${from} -> ${to}: ${routes.length} routes, ${schedules.length} schedules`);
    });
};
// Database Management System
class Database {
    constructor() {
        this.initDatabase();
    }

    initDatabase() {
        if (!localStorage.getItem('busSystem')) {
            this.createInitialData();
        }
    }

    createInitialData() {
        const initialData = {
            users: [],
            buses: [],
            routes: [],
            schedules: [],
            bookings: [],
            payments: [],
            adminSettings: {
                adminUser: 'admin',
                adminPass: 'admin123'
            }
        };
        
        // Create initial buses
        initialData.buses = this.createInitialBuses();
        
        // Create initial routes (13 ta viloyat uchun 13*12 = 156 ta kombinatsiya)
        initialData.routes = this.createInitialRoutes();
        
        // Create initial schedules (200+ reyslar)
        initialData.schedules = this.createInitialSchedules(initialData.routes, initialData.buses);
        
        // Add sample user for testing
        initialData.users = this.createSampleUsers();
        
        localStorage.setItem('busSystem', JSON.stringify(initialData));
        console.log('Initial data created with', initialData.routes.length, 'routes and', initialData.schedules.length, 'schedules');
    }

    createSampleUsers() {
        return [
            {
                id: 1,
                firstName: 'Test',
                lastName: 'Foydalanuvchi',
                email: 'test@test.com',
                phone: '+998901234567',
                password: 'test123',
                username: 'testuser',
                role: 'user',
                createdAt: new Date().toISOString(),
                bookings: []
            }
        ];
    }

    createInitialBuses() {
        return [
            { id: 1, busNumber: '01A123AA', busName: 'Sharq Express', totalSeats: 40, busType: 'comfort', amenities: ['WiFi', 'AC', 'TV'] },
            { id: 2, busNumber: '01B456BB', busName: 'Oʻzbekiston', totalSeats: 35, busType: 'luxury', amenities: ['WiFi', 'AC', 'TV', 'USB'] },
            { id: 3, busNumber: '01C789CC', busName: 'Safari', totalSeats: 30, busType: 'vip', amenities: ['WiFi', 'AC', 'TV', 'USB', 'Meal'] },
            { id: 4, busNumber: '01D012DD', busName: 'Samarqand', totalSeats: 45, busType: 'comfort', amenities: ['WiFi', 'AC'] },
            { id: 5, busNumber: '01E345EE', busName: 'Buxoro', totalSeats: 38, busType: 'luxury', amenities: ['WiFi', 'AC', 'TV', 'USB'] },
            { id: 6, busNumber: '01F678FF', busName: 'Jizzax', totalSeats: 42, busType: 'comfort', amenities: ['WiFi', 'AC'] },
            { id: 7, busNumber: '01G901GG', busName: 'Fargʻona', totalSeats: 36, busType: 'vip', amenities: ['WiFi', 'AC', 'TV', 'USB', 'Meal'] },
            { id: 8, busNumber: '01H234HH', busName: 'Andijon', totalSeats: 40, busType: 'comfort', amenities: ['WiFi', 'AC'] },
            { id: 9, busNumber: '01I567II', busName: 'Namangan', totalSeats: 44, busType: 'luxury', amenities: ['WiFi', 'AC', 'TV'] },
            { id: 10, busNumber: '01J890JJ', busName: 'Navoiy', totalSeats: 39, busType: 'comfort', amenities: ['WiFi', 'AC'] },
            { id: 11, busNumber: '01K123KK', busName: 'Qarshi', totalSeats: 41, busType: 'comfort', amenities: ['WiFi', 'AC'] },
            { id: 12, busNumber: '01L456LL', busName: 'Termiz', totalSeats: 37, busType: 'luxury', amenities: ['WiFi', 'AC', 'TV'] },
            { id: 13, busNumber: '01M789MM', busName: 'Nukus', totalSeats: 43, busType: 'comfort', amenities: ['WiFi', 'AC'] },
            { id: 14, busNumber: '01N012NN', busName: 'Urganch', totalSeats: 40, busType: 'luxury', amenities: ['WiFi', 'AC', 'TV', 'USB'] },
            { id: 15, busNumber: '01O345OO', busName: 'Guliston', totalSeats: 38, busType: 'comfort', amenities: ['WiFi', 'AC'] }
        ];
    }

    createInitialRoutes() {
        // 13 ta asosiy viloyat markazlari
        const cities = [
            'Toshkent',
            'Samarqand',
            'Buxoro',
            'Jizzax',
            'Andijon',
            'Fargʻona',
            'Namangan',
            'Qarshi',
            'Navoiy',
            'Urganch',
            'Nukus',
            'Termiz',
            'Guliston'
        ];

        const routes = [];
        let id = 1;

        // Har bir shahar uchun barcha boshqa shaharlarga yo'nalish yaratish (13*12 = 156 kombinatsiya)
        for (let i = 0; i < cities.length; i++) {
            for (let j = 0; j < cities.length; j++) {
                if (i !== j) {
                    const from = cities[i];
                    const to = cities[j];
                    
                    // Masofa va vaqtni hisoblash
                    let distance, time, price;
                    
                    // Asosiy yo'nalishlar uchun real ma'lumotlar
                    const routeConfig = {
                        // Toshkent
                        'Toshkent-Samarqand': { distance: 300, time: 4, price: 50000 },
                        'Toshkent-Buxoro': { distance: 600, time: 8, price: 75000 },
                        'Toshkent-Jizzax': { distance: 200, time: 3, price: 35000 },
                        'Toshkent-Andijon': { distance: 400, time: 6, price: 65000 },
                        'Toshkent-Fargʻona': { distance: 350, time: 5.5, price: 60000 },
                        'Toshkent-Namangan': { distance: 300, time: 5, price: 55000 },
                        'Toshkent-Qarshi': { distance: 520, time: 7, price: 70000 },
                        'Toshkent-Navoiy': { distance: 450, time: 6.5, price: 68000 },
                        'Toshkent-Urganch': { distance: 1000, time: 12, price: 120000 },
                        'Toshkent-Nukus': { distance: 1200, time: 14, price: 140000 },
                        'Toshkent-Termiz': { distance: 700, time: 9, price: 85000 },
                        'Toshkent-Guliston': { distance: 250, time: 4, price: 45000 },
                        
                        // Samarqand
                        'Samarqand-Buxoro': { distance: 300, time: 4, price: 45000 },
                        'Samarqand-Jizzax': { distance: 100, time: 1.5, price: 20000 },
                        'Samarqand-Andijon': { distance: 500, time: 7, price: 60000 },
                        'Samarqand-Fargʻona': { distance: 450, time: 6, price: 55000 },
                        'Samarqand-Namangan': { distance: 400, time: 5.5, price: 52000 },
                        'Samarqand-Qarshi': { distance: 220, time: 3, price: 35000 },
                        'Samarqand-Navoiy': { distance: 250, time: 3.5, price: 40000 },
                        'Samarqand-Urganch': { distance: 700, time: 9, price: 80000 },
                        'Samarqand-Nukus': { distance: 900, time: 11, price: 100000 },
                        'Samarqand-Termiz': { distance: 400, time: 6, price: 60000 },
                        'Samarqand-Guliston': { distance: 400, time: 6, price: 60000 },
                        
                        // Buxoro
                        'Buxoro-Jizzax': { distance: 400, time: 6, price: 60000 },
                        'Buxoro-Andijon': { distance: 800, time: 11, price: 90000 },
                        'Buxoro-Fargʻona': { distance: 750, time: 10, price: 85000 },
                        'Buxoro-Namangan': { distance: 700, time: 9, price: 80000 },
                        'Buxoro-Qarshi': { distance: 350, time: 5, price: 50000 },
                        'Buxoro-Navoiy': { distance: 150, time: 2.5, price: 25000 },
                        'Buxoro-Urganch': { distance: 400, time: 6, price: 60000 },
                        'Buxoro-Nukus': { distance: 700, time: 9, price: 80000 },
                        'Buxoro-Termiz': { distance: 500, time: 7, price: 65000 },
                        'Buxoro-Guliston': { distance: 700, time: 9, price: 80000 },
                        
                        // Jizzax
                        'Jizzax-Andijon': { distance: 400, time: 6, price: 60000 },
                        'Jizzax-Fargʻona': { distance: 350, time: 5, price: 55000 },
                        'Jizzax-Namangan': { distance: 300, time: 4.5, price: 50000 },
                        'Jizzax-Qarshi': { distance: 300, time: 4, price: 45000 },
                        'Jizzax-Navoiy': { distance: 300, time: 4, price: 45000 },
                        'Jizzax-Urganch': { distance: 800, time: 11, price: 90000 },
                        'Jizzax-Nukus': { distance: 1000, time: 13, price: 110000 },
                        'Jizzax-Termiz': { distance: 500, time: 7, price: 65000 },
                        'Jizzax-Guliston': { distance: 150, time: 2, price: 25000 },
                        
                        // Andijon
                        'Andijon-Fargʻona': { distance: 70, time: 1, price: 15000 },
                        'Andijon-Namangan': { distance: 50, time: 0.75, price: 12000 },
                        'Andijon-Qarshi': { distance: 600, time: 8, price: 70000 },
                        'Andijon-Navoiy': { distance: 700, time: 10, price: 80000 },
                        'Andijon-Urganch': { distance: 1100, time: 14, price: 120000 },
                        'Andijon-Nukus': { distance: 1300, time: 16, price: 140000 },
                        'Andijon-Termiz': { distance: 800, time: 11, price: 90000 },
                        'Andijon-Guliston': { distance: 500, time: 7, price: 60000 },
                        
                        // Fargʻona
                        'Fargʻona-Namangan': { distance: 80, time: 1.5, price: 20000 },
                        'Fargʻona-Qarshi': { distance: 550, time: 7.5, price: 65000 },
                        'Fargʻona-Navoiy': { distance: 650, time: 9, price: 75000 },
                        'Fargʻona-Urganch': { distance: 1050, time: 13, price: 115000 },
                        'Fargʻona-Nukus': { distance: 1250, time: 15, price: 135000 },
                        'Fargʻona-Termiz': { distance: 750, time: 10, price: 85000 },
                        'Fargʻona-Guliston': { distance: 450, time: 6, price: 55000 },
                        
                        // Namangan
                        'Namangan-Qarshi': { distance: 500, time: 7, price: 60000 },
                        'Namangan-Navoiy': { distance: 600, time: 8, price: 70000 },
                        'Namangan-Urganch': { distance: 1000, time: 13, price: 110000 },
                        'Namangan-Nukus': { distance: 1200, time: 15, price: 130000 },
                        'Namangan-Termiz': { distance: 700, time: 10, price: 80000 },
                        'Namangan-Guliston': { distance: 400, time: 5.5, price: 50000 },
                        
                        // Qarshi
                        'Qarshi-Navoiy': { distance: 300, time: 4, price: 45000 },
                        'Qarshi-Urganch': { distance: 600, time: 8, price: 70000 },
                        'Qarshi-Nukus': { distance: 800, time: 10, price: 90000 },
                        'Qarshi-Termiz': { distance: 300, time: 4, price: 45000 },
                        'Qarshi-Guliston': { distance: 400, time: 6, price: 60000 },
                        
                        // Navoiy
                        'Navoiy-Urganch': { distance: 600, time: 8, price: 70000 },
                        'Navoiy-Nukus': { distance: 800, time: 10, price: 90000 },
                        'Navoiy-Termiz': { distance: 550, time: 7.5, price: 65000 },
                        'Navoiy-Guliston': { distance: 500, time: 7, price: 60000 },
                        
                        // Urganch
                        'Urganch-Nukus': { distance: 200, time: 3, price: 35000 },
                        'Urganch-Termiz': { distance: 900, time: 12, price: 100000 },
                        'Urganch-Guliston': { distance: 900, time: 12, price: 100000 },
                        
                        // Nukus
                        'Nukus-Termiz': { distance: 1100, time: 14, price: 120000 },
                        'Nukus-Guliston': { distance: 1100, time: 14, price: 120000 },
                        
                        // Termiz
                        'Termiz-Guliston': { distance: 700, time: 9, price: 80000 }
                    };

                    const key = `${from}-${to}`;
                    const reverseKey = `${to}-${from}`;
                    
                    if (routeConfig[key]) {
                        distance = routeConfig[key].distance;
                        time = routeConfig[key].time;
                        price = routeConfig[key].price;
                    } else if (routeConfig[reverseKey]) {
                        distance = routeConfig[reverseKey].distance;
                        time = routeConfig[reverseKey].time;
                        price = routeConfig[reverseKey].price;
                    } else {
                        // Tasodifiy masofa va narx
                        distance = 100 + Math.floor(Math.random() * 800);
                        time = Math.max(1, Math.round(distance / 70)); // 70 km/soat
                        price = Math.round(distance * 120);
                        
                        // Minimal va maksimal narxlar
                        if (price < 15000) price = 15000;
                        if (price > 150000) price = 150000;
                    }

                    routes.push({
                        id: id++,
                        fromCity: from,
                        toCity: to,
                        distance: distance,
                        travelTime: time + ' soat',
                        price: price
                    });
                }
            }
        }

        console.log(`Created ${routes.length} routes (${cities.length} cities = ${cities.length * (cities.length - 1)} combinations)`);
        return routes;
    }

    createInitialSchedules(routes, buses) {
        const schedules = [];
        let scheduleId = 1;
        
        // Bugun va keyingi 60 kun uchun reyslar yaratish
        const today = new Date();
        
        // Har bir yo'nalish uchun kamida 1-3 ta reys yaratish
        routes.forEach(route => {
            const daysCount = 60; // 60 kun davomida
            const schedulesPerRoute = 1 + Math.floor(Math.random() * 3); // 1-3 ta reys
            
            for (let i = 0; i < schedulesPerRoute; i++) {
                // Tasodifiy kun tanlash
                const dayOffset = Math.floor(Math.random() * daysCount);
                const date = new Date(today);
                date.setDate(date.getDate() + dayOffset);
                
                // Tasodifiy avtobus tanlash
                const busIndex = Math.floor(Math.random() * buses.length);
                const bus = buses[busIndex];
                
                // Ketish vaqti (5:00 - 23:00 oralig'ida)
                const hour = 5 + Math.floor(Math.random() * 19);
                const minute = Math.floor(Math.random() * 4) * 15; // 0, 15, 30, 45
                
                const departureTime = new Date(date);
                departureTime.setHours(hour, minute, 0, 0);
                
                // Yetib borish vaqtini hisoblash
                const travelTime = parseInt(route.travelTime);
                const arrivalTime = new Date(departureTime);
                arrivalTime.setHours(arrivalTime.getHours() + travelTime);
                
                // Narxni ±20% o'zgartirish
                const basePrice = route.price || 50000;
                const priceVariation = Math.floor(Math.random() * 40000) - 20000;
                const finalPrice = Math.max(15000, basePrice + priceVariation);
                
                // Bo'sh o'rinlar (40-95%)
                const availableSeatsPercentage = 40 + Math.floor(Math.random() * 56);
                const availableSeatsCount = Math.floor(bus.totalSeats * availableSeatsPercentage / 100);
                
                // O'rin raqamlarini yaratish
                const availableSeats = [];
                for (let seatNum = 1; seatNum <= availableSeatsCount; seatNum++) {
                    availableSeats.push(seatNum);
                }
                
                schedules.push({
                    id: scheduleId++,
                    routeId: route.id,
                    busId: bus.id,
                    departureTime: departureTime.toISOString(),
                    arrivalTime: arrivalTime.toISOString(),
                    price: finalPrice,
                    totalSeats: bus.totalSeats,
                    availableSeats: availableSeats,
                    status: 'active'
                });
            }
        });
        
        console.log(`Created ${schedules.length} schedules for ${routes.length} routes`);
        return schedules;
    }

    // ==================== GETTER METHODS ====================
    
    getData() {
        const data = localStorage.getItem('busSystem');
        if (!data) {
            this.createInitialData();
            return this.getData();
        }
        return JSON.parse(data);
    }

    saveData(data) {
        localStorage.setItem('busSystem', JSON.stringify(data));
    }

    // User methods
    createUser(user) {
        const data = this.getData();
        user.id = Date.now();
        user.role = 'user';
        user.createdAt = new Date().toISOString();
        user.bookings = [];
        data.users.push(user);
        this.saveData(data);
        return user;
    }

    getUserByEmail(email) {
        const data = this.getData();
        return data.users.find(user => user.email === email);
    }

    getUserById(id) {
        const data = this.getData();
        return data.users.find(user => user.id === id);
    }

    getAllUsers() {
        return this.getData().users;
    }

    // Route methods
    getRoutes() {
        return this.getData().routes;
    }

    getRouteById(id) {
        return this.getRoutes().find(route => route.id === id);
    }

    getRoutesByCities(fromCity, toCity) {
        const allRoutes = this.getRoutes();
        return allRoutes.filter(route => 
            route.fromCity.toLowerCase().trim() === fromCity.toLowerCase().trim() && 
            route.toCity.toLowerCase().trim() === toCity.toLowerCase().trim()
        );
    }

    getAllRoutesFromCity(fromCity) {
        return this.getRoutes().filter(route => 
            route.fromCity.toLowerCase().trim() === fromCity.toLowerCase().trim()
        );
    }

    getAllRoutesToCity(toCity) {
        return this.getRoutes().filter(route => 
            route.toCity.toLowerCase().trim() === toCity.toLowerCase().trim()
        );
    }

    createRoute(route) {
        const data = this.getData();
        route.id = Date.now();
        data.routes.push(route);
        this.saveData(data);
        return route;
    }

    // Schedule methods - TO'G'RILANGAN VERSIYA
    getSchedules() {
        const data = this.getData();
        return data.schedules || [];
    }

    getScheduleById(id) {
        return this.getSchedules().find(schedule => schedule.id === id);
    }

    getSchedulesByRouteId(routeId) {
        return this.getSchedules().filter(schedule => schedule.routeId === routeId);
    }

    getSchedulesByCities(fromCity, toCity, date = null) {
        console.log(`Searching schedules from ${fromCity} to ${toCity} on ${date}`);
        
        // Barcha yo'nalishlarni olish
        const allRoutes = this.getRoutes();
        
        // Berilgan shaharlar orasidagi yo'nalishlarni topish
        const matchingRoutes = allRoutes.filter(route => 
            route.fromCity.toLowerCase().trim() === fromCity.toLowerCase().trim() && 
            route.toCity.toLowerCase().trim() === toCity.toLowerCase().trim()
        );
        
        console.log(`Found ${matchingRoutes.length} matching routes for ${fromCity} -> ${toCity}`);
        
        return this.getSchedulesForRoutes(matchingRoutes, date);
    }

    // Yordamchi funksiya: yo'nalishlar uchun reyslarni olish
    getSchedulesForRoutes(routes, date) {
        const allSchedules = this.getSchedules();
        const filteredSchedules = [];
        const now = new Date();
        
        routes.forEach(route => {
            const routeSchedules = allSchedules.filter(schedule => {
                // Yo'nalish ID si mos kelishi kerak
                if (schedule.routeId !== route.id) return false;
                
                // Bo'sh o'rinlar bo'lishi kerak
                if (!schedule.availableSeats || schedule.availableSeats.length === 0) return false;
                
                // Kelajakdagi reyslar
                if (new Date(schedule.departureTime) <= now) return false;
                
                // Agar sana berilgan bo'lsa, faqat o'sha kunni filter qilish
                if (date) {
                    const scheduleDate = new Date(schedule.departureTime).toISOString().split('T')[0];
                    const selectedDate = new Date(date).toISOString().split('T')[0];
                    return scheduleDate === selectedDate;
                }
                
                return true;
            });
            
            routeSchedules.forEach(schedule => {
                filteredSchedules.push({
                    ...schedule,
                    routeInfo: route
                });
            });
        });
        
        // Vaqt bo'yicha saralash
        filteredSchedules.sort((a, b) => 
            new Date(a.departureTime) - new Date(b.departureTime)
        );
        
        console.log(`Total schedules found: ${filteredSchedules.length}`);
        return filteredSchedules;
    }

    // Bus methods
    getBuses() {
        return this.getData().buses;
    }

    getBusById(id) {
        return this.getBuses().find(bus => bus.id === id);
    }

    // Booking methods
    createBooking(booking) {
        const data = this.getData();
        booking.id = Date.now();
        booking.bookingDate = new Date().toISOString();
        booking.status = 'confirmed';
        booking.paymentStatus = 'completed';
        data.bookings.push(booking);
        
        // Reysdagi o'rinni band qilish
        const scheduleIndex = data.schedules.findIndex(s => s.id === booking.scheduleId);
        if (scheduleIndex !== -1) {
            const seatIndex = data.schedules[scheduleIndex].availableSeats.indexOf(booking.seatNumber);
            if (seatIndex !== -1) {
                data.schedules[scheduleIndex].availableSeats.splice(seatIndex, 1);
            }
        }
        
        this.saveData(data);
        return booking;
    }

    getBookings() {
        return this.getData().bookings;
    }

    getBookingsByUserId(userId) {
        return this.getBookings().filter(booking => booking.userId === userId);
    }

    // Payment methods
    createPayment(payment) {
        const data = this.getData();
        payment.id = Date.now();
        payment.paymentDate = new Date().toISOString();
        payment.status = 'completed';
        data.payments.push(payment);
        this.saveData(data);
        return payment;
    }

    // Admin authentication
    verifyAdmin(username, password) {
        const data = this.getData();
        return username === data.adminSettings.adminUser && 
               password === data.adminSettings.adminPass;
    }

    // Statistics
    getStatistics() {
        const data = this.getData();
        const today = new Date().toDateString();
        
        const todayBookings = data.bookings.filter(b => 
            new Date(b.bookingDate).toDateString() === today
        );
        
        const totalRevenue = data.bookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
        
        return {
            totalBookings: data.bookings.length,
            totalUsers: data.users.length,
            totalRevenue: totalRevenue,
            todayBookings: todayBookings.length,
            pendingBookings: data.bookings.filter(b => b.status === 'pending').length,
            completedPayments: data.payments.filter(p => p.status === 'completed').length,
            activeSchedules: data.schedules.length,
            activeRoutes: data.routes.length,
            activeBuses: data.buses.length
        };
    }

    // Test function to check data
    testData() {
        console.log('=== DATABASE TEST ===');
        console.log('Total users:', this.getAllUsers().length);
        console.log('Total routes:', this.getRoutes().length);
        console.log('Total schedules:', this.getSchedules().length);
        console.log('Total buses:', this.getBuses().length);
        console.log('Total bookings:', this.getBookings().length);
        
        // Test specific routes
        const testRoutes = [
            ['Toshkent', 'Samarqand'],
            ['Samarqand', 'Toshkent'],
            ['Jizzax', 'Fargʻona'],
            ['Fargʻona', 'Jizzax'],
            ['Andijon', 'Namangan'],
            ['Namangan', 'Andijon']
        ];
        
        testRoutes.forEach(([from, to]) => {
            const routes = this.getRoutesByCities(from, to);
            const schedules = this.getSchedulesByCities(from, to);
            console.log(`${from} -> ${to}: ${routes.length} routes, ${schedules.length} schedules`);
        });
    }

    // Function to add more schedules if needed
    addMoreSchedules(count = 100) {
        const data = this.getData();
        const routes = data.routes;
        const buses = data.buses;
        
        const newSchedules = [];
        const startId = data.schedules.length + 1;
        
        // Har bir yo'nalish uchun qo'shimcha reyslar qo'shish
        routes.forEach(route => {
            const schedulesPerRoute = Math.ceil(count / routes.length);
            
            for (let i = 0; i < schedulesPerRoute; i++) {
                // Tasodifiy avtobus tanlash
                const busIndex = Math.floor(Math.random() * buses.length);
                const bus = buses[busIndex];
                
                // Tasodifiy sana (keyingi 60 kun ichida)
                const daysFromNow = Math.floor(Math.random() * 60);
                const date = new Date();
                date.setDate(date.getDate() + daysFromNow);
                
                // Ketish vaqti
                const hour = 5 + Math.floor(Math.random() * 19);
                const minute = Math.floor(Math.random() * 4) * 15;
                
                const departureTime = new Date(date);
                departureTime.setHours(hour, minute, 0, 0);
                
                // Yetib borish vaqti
                const travelTime = parseInt(route.travelTime);
                const arrivalTime = new Date(departureTime);
                arrivalTime.setHours(arrivalTime.getHours() + travelTime);
                
                // Narx
                const price = route.price + Math.floor(Math.random() * 20000) - 10000;
                
                // Bo'sh o'rinlar
                const availableSeatsCount = Math.floor(bus.totalSeats * (40 + Math.floor(Math.random() * 51)) / 100);
                const availableSeats = [];
                for (let seatNum = 1; seatNum <= availableSeatsCount; seatNum++) {
                    availableSeats.push(seatNum);
                }
                
                newSchedules.push({
                    id: startId + newSchedules.length,
                    routeId: route.id,
                    busId: bus.id,
                    departureTime: departureTime.toISOString(),
                    arrivalTime: arrivalTime.toISOString(),
                    price: Math.max(15000, price),
                    totalSeats: bus.totalSeats,
                    availableSeats: availableSeats,
                    status: 'active'
                });
                
                if (newSchedules.length >= count) break;
            }
            
            if (newSchedules.length >= count) return;
        });
        
        data.schedules = [...data.schedules, ...newSchedules];
        this.saveData(data);
        
        console.log(`Added ${newSchedules.length} new schedules. Total: ${data.schedules.length}`);
        return newSchedules.length;
    }
}

// Create global database instance
const db = new Database();

// Test uchun qo'shimcha funksiya
window.testAllRoutes = function() {
    console.log('=== Testing All Routes ===');
    
    const cities = [
        'Toshkent', 'Samarqand', 'Buxoro', 'Jizzax', 'Andijon',
        'Fargʻona', 'Namangan', 'Qarshi', 'Navoiy', 'Urganch',
        'Nukus', 'Termiz', 'Guliston'
    ];
    
    let totalSchedules = 0;
    
    cities.forEach(from => {
        cities.forEach(to => {
            if (from !== to) {
                const schedules = db.getSchedulesByCities(from, to);
                if (schedules.length > 0) {
                    console.log(`✓ ${from} -> ${to}: ${schedules.length} reys`);
                    totalSchedules += schedules.length;
                } else {
                    console.log(`✗ ${from} -> ${to}: 0 reys`);
                }
            }
        });
    });
    
    console.log(`Total schedules found: ${totalSchedules}`);
    alert(`Test yakunlandi. Jami ${totalSchedules} ta reys topildi.`);
};

// Auto-initialize with enough data
document.addEventListener('DOMContentLoaded', function() {
    const data = db.getData();
    
    // Agar reyslar yetarli bo'lmasa, qo'shimcha yaratish
    if (data.schedules.length < 200) {
        console.log('Adding more schedules automatically...');
        const needed = 200 - data.schedules.length;
        db.addMoreSchedules(needed);
    }
    
    console.log('Database initialized:');
    console.log('- Routes:', data.routes.length, '(expected: 156)');
    console.log('- Schedules:', data.schedules.length);
    console.log('- Buses:', data.buses.length);
    
    // Barcha yo'nalishlar mavjudligini tekshirish
    console.log('\nChecking route availability...');
    const routes = db.getRoutes();
    const uniqueFromCities = [...new Set(routes.map(r => r.fromCity))];
    const uniqueToCities = [...new Set(routes.map(r => r.toCity))];
    
    console.log('Unique departure cities:', uniqueFromCities.length);
    console.log('Unique arrival cities:', uniqueToCities.length);
});
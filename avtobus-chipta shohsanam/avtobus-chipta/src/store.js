const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'database.json');

const cities = [
  'Toshkent',
  'Samarqand',
  'Buxoro',
  'Jizzax',
  'Andijon',
  "Farg'ona",
  'Namangan',
  'Qarshi',
  'Navoiy',
  'Urganch',
  'Nukus',
  'Termiz',
  'Guliston'
];

const knownRoutes = {
  'Toshkent-Samarqand': [300, 4, 50000],
  'Toshkent-Buxoro': [600, 8, 75000],
  'Toshkent-Jizzax': [200, 3, 35000],
  'Toshkent-Andijon': [400, 6, 65000],
  "Toshkent-Farg'ona": [350, 5.5, 60000],
  'Toshkent-Namangan': [300, 5, 55000],
  'Toshkent-Qarshi': [520, 7, 70000],
  'Toshkent-Navoiy': [450, 6.5, 68000],
  'Toshkent-Urganch': [1000, 12, 120000],
  'Toshkent-Nukus': [1200, 14, 140000],
  'Toshkent-Termiz': [700, 9, 85000],
  'Toshkent-Guliston': [250, 4, 45000],
  'Samarqand-Buxoro': [300, 4, 45000],
  'Samarqand-Jizzax': [100, 1.5, 20000],
  'Samarqand-Qarshi': [220, 3, 35000],
  'Buxoro-Navoiy': [150, 2.5, 25000],
  'Andijon-Namangan': [50, 0.75, 12000],
  "Andijon-Farg'ona": [70, 1, 15000],
  "Farg'ona-Namangan": [80, 1.5, 20000],
  'Urganch-Nukus': [200, 3, 35000],
  'Qarshi-Termiz': [300, 4, 45000],
  'Jizzax-Guliston': [150, 2, 25000]
};

function ensure() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) write(seed());
}

function read() {
  ensure();
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function write(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function nextId(items) {
  return items.reduce((max, item) => Math.max(max, Number(item.id || 0)), 0) + 1;
}

function routeValues(from, to, fromIndex, toIndex) {
  const key = `${from}-${to}`;
  const reverseKey = `${to}-${from}`;
  const direct = knownRoutes[key] || knownRoutes[reverseKey];
  if (direct) return direct;

  const gap = Math.abs(fromIndex - toIndex) + 1;
  const distance = 140 + gap * 65 + ((fromIndex + 1) * (toIndex + 3)) % 180;
  const hours = Math.max(1, Math.round((distance / 70) * 2) / 2);
  const price = Math.max(15000, Math.min(150000, Math.round(distance * 125 / 1000) * 1000));
  return [distance, hours, price];
}

function seatList(count) {
  return Array.from({ length: count }, (_, index) => index + 1);
}

function seed() {
  const buses = [
    { id: 1, busNumber: '01A123AA', busName: 'Sharq Express', totalSeats: 40, busType: 'comfort', amenities: ['WiFi', 'AC', 'TV'] },
    { id: 2, busNumber: '01B456BB', busName: "O'zbekiston", totalSeats: 35, busType: 'luxury', amenities: ['WiFi', 'AC', 'TV', 'USB'] },
    { id: 3, busNumber: '01C789CC', busName: 'Safari VIP', totalSeats: 30, busType: 'vip', amenities: ['WiFi', 'AC', 'TV', 'USB', 'Meal'] },
    { id: 4, busNumber: '01D012DD', busName: 'Samarqand Line', totalSeats: 45, busType: 'comfort', amenities: ['WiFi', 'AC'] },
    { id: 5, busNumber: '01E345EE', busName: 'Buxoro Travel', totalSeats: 38, busType: 'luxury', amenities: ['WiFi', 'AC', 'TV', 'USB'] },
    { id: 6, busNumber: '01F678FF', busName: 'Vodiy Komfort', totalSeats: 42, busType: 'comfort', amenities: ['WiFi', 'AC'] },
    { id: 7, busNumber: '01G901GG', busName: "Farg'ona Premium", totalSeats: 36, busType: 'vip', amenities: ['WiFi', 'AC', 'TV', 'USB'] },
    { id: 8, busNumber: '01H234HH', busName: "Termiz Yo'li", totalSeats: 40, busType: 'standard', amenities: ['AC'] }
  ];

  const routes = [];
  let routeId = 1;
  cities.forEach((from, fromIndex) => {
    cities.forEach((to, toIndex) => {
      if (from === to) return;
      const [distance, hours, price] = routeValues(from, to, fromIndex, toIndex);
      routes.push({
        id: routeId++,
        fromCity: from,
        toCity: to,
        distance,
        travelTime: `${hours} soat`,
        price
      });
    });
  });

  const schedules = [];
  let scheduleId = 1;
  const base = new Date();
  base.setHours(0, 0, 0, 0);

  routes.forEach((route, routeIndex) => {
    const dailyCount = routeIndex % 3 === 0 ? 2 : 1;
    for (let day = 0; day < 21; day += 1) {
      for (let trip = 0; trip < dailyCount; trip += 1) {
        const bus = buses[(routeIndex + day + trip) % buses.length];
        const departure = new Date(base);
        departure.setDate(base.getDate() + day + 1);
        departure.setHours(6 + ((routeIndex + trip * 5) % 15), trip === 0 ? 0 : 30, 0, 0);

        const hours = Number.parseFloat(route.travelTime);
        const arrival = new Date(departure);
        arrival.setMinutes(arrival.getMinutes() + Math.round(hours * 60));

        const soldSeats = (routeIndex + day + trip) % 8;
        schedules.push({
          id: scheduleId++,
          routeId: route.id,
          busId: bus.id,
          departureTime: departure.toISOString(),
          arrivalTime: arrival.toISOString(),
          price: Math.max(12000, route.price + (((day + trip) % 5) - 2) * 5000),
          totalSeats: bus.totalSeats,
          availableSeats: seatList(bus.totalSeats).slice(soldSeats),
          status: 'active'
        });
      }
    }
  });

  return {
    users: [
      {
        id: 1,
        firstName: 'Test',
        lastName: 'Foydalanuvchi',
        email: 'test@test.com',
        phone: '901234567',
        password: 'test123',
        role: 'user',
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ],
    buses,
    routes,
    schedules,
    bookings: [],
    payments: [],
    admin: {
      username: 'admin',
      password: 'admin123'
    },
    settings: {
      siteName: 'BiletUZ',
      phone: '+998 71 123 45 67',
      email: 'info@bilet.uz'
    }
  };
}

function cleanRoute(payload) {
  const fromCity = String(payload.fromCity || '').trim();
  const toCity = String(payload.toCity || '').trim();
  const distance = Number.parseInt(payload.distance, 10);
  const price = Number.parseInt(payload.price, 10);
  const travelTime = String(payload.travelTime || '').trim();

  if (fromCity.length < 2 || toCity.length < 2 || fromCity === toCity || !distance || !price || travelTime.length < 2) {
    return null;
  }
  return { fromCity, toCity, distance, travelTime, price };
}

function cleanBus(payload) {
  const busNumber = String(payload.busNumber || '').trim().toUpperCase();
  const busName = String(payload.busName || '').trim();
  const totalSeats = Number.parseInt(payload.totalSeats, 10);
  const busType = String(payload.busType || 'standard').trim();
  const amenities = Array.isArray(payload.amenities) ? payload.amenities.map(String).filter(Boolean) : [];

  if (busNumber.length < 5 || busName.length < 2 || !totalSeats || totalSeats < 8 || totalSeats > 80) return null;
  return { busNumber, busName, totalSeats, busType, amenities };
}

function cleanSchedule(payload, data, existing = null) {
  const routeId = Number.parseInt(payload.routeId, 10);
  const busId = Number.parseInt(payload.busId, 10);
  const route = data.routes.find((item) => item.id === routeId);
  const bus = data.buses.find((item) => item.id === busId);
  const departure = new Date(payload.departureTime);
  const arrival = new Date(payload.arrivalTime);
  const price = Number.parseInt(payload.price, 10);
  const status = String(payload.status || 'active');

  if (!route || !bus || Number.isNaN(departure.getTime()) || Number.isNaN(arrival.getTime()) || arrival <= departure || !price || price < 1000) {
    return null;
  }
  if (!['active', 'cancelled'].includes(status)) return null;

  let availableSeats = seatList(bus.totalSeats);
  if (existing) {
    const booked = seatList(existing.totalSeats).filter((seat) => !existing.availableSeats.includes(seat));
    availableSeats = seatList(bus.totalSeats).filter((seat) => !booked.includes(seat));
  }

  return {
    routeId,
    busId,
    departureTime: departure.toISOString(),
    arrivalTime: arrival.toISOString(),
    price,
    totalSeats: bus.totalSeats,
    availableSeats,
    status
  };
}

module.exports = {
  ensure,
  read,
  write,
  nextId,
  cleanRoute,
  cleanBus,
  cleanSchedule
};

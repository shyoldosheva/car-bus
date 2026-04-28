const express = require('express');
const path = require('path');
const crypto = require('crypto');
const store = require('./src/store');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const sessions = new Map();

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/admin', express.static(path.join(__dirname, 'admin')));

function publicUser(user) {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
}

function tokenFor(userId, role) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { userId, role, createdAt: Date.now() });
  return token;
}

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const session = sessions.get(token);
  if (!session) return res.status(401).json({ message: 'Avtorizatsiya kerak' });
  req.session = session;
  next();
}

function adminAuth(req, res, next) {
  auth(req, res, () => {
    if (req.session.role !== 'admin') return res.status(403).json({ message: 'Admin huquqi kerak' });
    next();
  });
}

function toInt(value) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function withDetails(data, schedule) {
  const route = data.routes.find((item) => item.id === schedule.routeId);
  const bus = data.buses.find((item) => item.id === schedule.busId);
  return { ...schedule, route, bus };
}

function bookingDetails(data, booking) {
  const schedule = data.schedules.find((item) => item.id === booking.scheduleId);
  const route = schedule ? data.routes.find((item) => item.id === schedule.routeId) : null;
  const bus = schedule ? data.buses.find((item) => item.id === schedule.busId) : null;
  const user = data.users.find((item) => item.id === booking.userId);
  const payment = data.payments.find((item) => item.bookingId === booking.id);
  return { ...booking, schedule, route, bus, user: publicUser(user), payment };
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.get('/api/meta', (req, res) => {
  const data = store.read();
  const cities = [...new Set(data.routes.flatMap((route) => [route.fromCity, route.toCity]))].sort();
  res.json({ cities, settings: data.settings });
});

app.post('/api/auth/register', (req, res) => {
  const firstName = String(req.body.firstName || '').trim();
  const lastName = String(req.body.lastName || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').replace(/\D/g, '');
  const password = String(req.body.password || '');

  if (firstName.length < 2 || lastName.length < 2) return res.status(400).json({ message: "Ism va familiya kamida 2 ta belgidan iborat bo'lishi kerak" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: "Email noto'g'ri" });
  if (!/^\d{9}$/.test(phone)) return res.status(400).json({ message: "Telefon 9 ta raqamdan iborat bo'lishi kerak" });
  if (password.length < 6) return res.status(400).json({ message: "Parol kamida 6 ta belgidan iborat bo'lishi kerak" });

  const data = store.read();
  if (data.users.some((user) => user.email === email)) return res.status(409).json({ message: "Bu email ro'yxatdan o'tgan" });
  if (data.users.some((user) => user.phone === phone)) return res.status(409).json({ message: "Bu telefon ro'yxatdan o'tgan" });

  const user = {
    id: store.nextId(data.users),
    firstName,
    lastName,
    email,
    phone,
    password,
    role: 'user',
    isActive: true,
    createdAt: new Date().toISOString()
  };
  data.users.push(user);
  store.write(data);

  res.status(201).json({ token: tokenFor(user.id, 'user'), user: publicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const data = store.read();
  const user = data.users.find((item) => item.email === email && item.password === password);

  if (!user || user.isActive === false) return res.status(401).json({ message: "Login yoki parol noto'g'ri" });
  res.json({ token: tokenFor(user.id, 'user'), user: publicUser(user) });
});

app.post('/api/admin/login', (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  const data = store.read();
  if (username !== data.admin.username || password !== data.admin.password) {
    return res.status(401).json({ message: "Login yoki parol noto'g'ri" });
  }
  res.json({ token: tokenFor('admin', 'admin'), admin: { username } });
});

app.get('/api/me', auth, (req, res) => {
  if (req.session.role === 'admin') return res.json({ role: 'admin' });
  const data = store.read();
  res.json({ user: publicUser(data.users.find((user) => user.id === req.session.userId)) });
});

app.patch('/api/me', auth, (req, res) => {
  const data = store.read();
  const user = data.users.find((item) => item.id === req.session.userId);
  if (!user) return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });

  const firstName = String(req.body.firstName || '').trim();
  const lastName = String(req.body.lastName || '').trim();
  const phone = String(req.body.phone || '').replace(/\D/g, '');
  if (firstName.length < 2 || lastName.length < 2 || !/^\d{9}$/.test(phone)) {
    return res.status(400).json({ message: "Profil ma'lumotlari noto'g'ri" });
  }
  user.firstName = firstName;
  user.lastName = lastName;
  user.phone = phone;
  store.write(data);
  res.json({ user: publicUser(user) });
});

app.patch('/api/me/password', auth, (req, res) => {
  const data = store.read();
  const user = data.users.find((item) => item.id === req.session.userId);
  if (!user) return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
  if (user.password !== String(req.body.currentPassword || '')) return res.status(400).json({ message: "Joriy parol noto'g'ri" });
  const newPassword = String(req.body.newPassword || '');
  if (newPassword.length < 6) return res.status(400).json({ message: "Yangi parol kamida 6 ta belgidan iborat bo'lishi kerak" });
  user.password = newPassword;
  store.write(data);
  res.json({ ok: true });
});

app.get('/api/routes', (req, res) => {
  res.json(store.read().routes);
});

app.get('/api/buses', adminAuth, (req, res) => {
  res.json(store.read().buses);
});

app.get('/api/schedules', (req, res) => {
  const fromCity = String(req.query.fromCity || '').trim().toLowerCase();
  const toCity = String(req.query.toCity || '').trim().toLowerCase();
  const date = String(req.query.date || '').trim();
  const data = store.read();
  const now = new Date();

  let schedules = data.schedules
    .filter((schedule) => schedule.status !== 'cancelled')
    .filter((schedule) => new Date(schedule.departureTime) > now)
    .map((schedule) => withDetails(data, schedule))
    .filter((schedule) => schedule.route && schedule.bus);

  if (fromCity) schedules = schedules.filter((schedule) => schedule.route.fromCity.toLowerCase() === fromCity);
  if (toCity) schedules = schedules.filter((schedule) => schedule.route.toCity.toLowerCase() === toCity);
  if (date) schedules = schedules.filter((schedule) => schedule.departureTime.slice(0, 10) === date);

  schedules.sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));
  res.json(schedules);
});

app.get('/api/schedules/:id', (req, res) => {
  const id = toInt(req.params.id);
  const data = store.read();
  const schedule = data.schedules.find((item) => item.id === id);
  if (!schedule) return res.status(404).json({ message: 'Reys topilmadi' });
  res.json(withDetails(data, schedule));
});

app.post('/api/bookings', auth, (req, res) => {
  const scheduleId = toInt(req.body.scheduleId);
  const seatNumber = toInt(req.body.seatNumber);
  const passengerName = String(req.body.passengerName || '').trim();
  const passengerPhone = String(req.body.passengerPhone || '').replace(/\D/g, '');
  const paymentMethod = String(req.body.paymentMethod || '').trim();

  if (!scheduleId || !seatNumber || passengerName.length < 2 || !/^\d{9}$/.test(passengerPhone) || !paymentMethod) {
    return res.status(400).json({ message: "Bron ma'lumotlari to'liq emas" });
  }

  const data = store.read();
  const schedule = data.schedules.find((item) => item.id === scheduleId);
  if (!schedule || schedule.status !== 'active') return res.status(404).json({ message: 'Faol reys topilmadi' });
  if (new Date(schedule.departureTime) <= new Date()) return res.status(400).json({ message: "Bu reys vaqti o'tib ketgan" });
  if (!schedule.availableSeats.includes(seatNumber)) return res.status(409).json({ message: "Bu o'rin band qilingan" });

  schedule.availableSeats = schedule.availableSeats.filter((seat) => seat !== seatNumber);
  const booking = {
    id: store.nextId(data.bookings),
    userId: req.session.userId,
    scheduleId,
    seatNumber,
    passengerName,
    passengerPhone,
    totalPrice: schedule.price,
    status: 'confirmed',
    paymentStatus: 'completed',
    bookingDate: new Date().toISOString()
  };
  const payment = {
    id: store.nextId(data.payments),
    bookingId: booking.id,
    amount: schedule.price,
    paymentMethod,
    status: 'completed',
    paymentDate: new Date().toISOString()
  };
  data.bookings.push(booking);
  data.payments.push(payment);
  store.write(data);
  res.status(201).json(bookingDetails(data, booking));
});

app.get('/api/my/bookings', auth, (req, res) => {
  const data = store.read();
  res.json(data.bookings.filter((booking) => booking.userId === req.session.userId).map((booking) => bookingDetails(data, booking)));
});

app.get('/api/admin/summary', adminAuth, (req, res) => {
  const data = store.read();
  const today = new Date().toISOString().slice(0, 10);
  const revenue = data.bookings.reduce((sum, booking) => sum + Number(booking.totalPrice || 0), 0);
  const last7Days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    return {
      date: key,
      bookings: data.bookings.filter((booking) => booking.bookingDate.slice(0, 10) === key).length
    };
  });

  res.json({
    stats: {
      bookings: data.bookings.length,
      users: data.users.length,
      revenue,
      buses: data.buses.length,
      routes: data.routes.length,
      schedules: data.schedules.length,
      todayBookings: data.bookings.filter((booking) => booking.bookingDate.slice(0, 10) === today).length
    },
    recentBookings: data.bookings.slice(-8).reverse().map((booking) => bookingDetails(data, booking)),
    last7Days
  });
});

app.get('/api/admin/bookings', adminAuth, (req, res) => {
  const data = store.read();
  res.json(data.bookings.slice().reverse().map((booking) => bookingDetails(data, booking)));
});

app.patch('/api/admin/bookings/:id', adminAuth, (req, res) => {
  const id = toInt(req.params.id);
  const status = String(req.body.status || '');
  if (!['pending', 'confirmed', 'cancelled'].includes(status)) return res.status(400).json({ message: "Status noto'g'ri" });
  const data = store.read();
  const booking = data.bookings.find((item) => item.id === id);
  if (!booking) return res.status(404).json({ message: 'Bron topilmadi' });
  booking.status = status;
  if (status === 'cancelled') booking.paymentStatus = 'refunded';
  store.write(data);
  res.json(bookingDetails(data, booking));
});

app.delete('/api/admin/bookings/:id', adminAuth, (req, res) => {
  const id = toInt(req.params.id);
  const data = store.read();
  const booking = data.bookings.find((item) => item.id === id);
  if (!booking) return res.status(404).json({ message: 'Bron topilmadi' });
  const schedule = data.schedules.find((item) => item.id === booking.scheduleId);
  if (schedule && !schedule.availableSeats.includes(booking.seatNumber)) {
    schedule.availableSeats.push(booking.seatNumber);
    schedule.availableSeats.sort((a, b) => a - b);
  }
  data.bookings = data.bookings.filter((item) => item.id !== id);
  data.payments = data.payments.filter((item) => item.bookingId !== id);
  store.write(data);
  res.json({ ok: true });
});

app.get('/api/admin/routes', adminAuth, (req, res) => res.json(store.read().routes));

app.post('/api/admin/routes', adminAuth, (req, res) => {
  const route = store.cleanRoute(req.body);
  if (!route) return res.status(400).json({ message: "Yo'nalish ma'lumotlari noto'g'ri" });
  const data = store.read();
  route.id = store.nextId(data.routes);
  data.routes.push(route);
  store.write(data);
  res.status(201).json(route);
});

app.patch('/api/admin/routes/:id', adminAuth, (req, res) => {
  const data = store.read();
  const route = data.routes.find((item) => item.id === toInt(req.params.id));
  const cleaned = store.cleanRoute(req.body);
  if (!route || !cleaned) return res.status(404).json({ message: "Yo'nalish topilmadi yoki ma'lumot noto'g'ri" });
  Object.assign(route, cleaned);
  store.write(data);
  res.json(route);
});

app.delete('/api/admin/routes/:id', adminAuth, (req, res) => {
  const id = toInt(req.params.id);
  const data = store.read();
  if (data.schedules.some((schedule) => schedule.routeId === id)) return res.status(409).json({ message: "Bu yo'nalishda reyslar bor" });
  data.routes = data.routes.filter((route) => route.id !== id);
  store.write(data);
  res.json({ ok: true });
});

app.get('/api/admin/buses', adminAuth, (req, res) => res.json(store.read().buses));

app.post('/api/admin/buses', adminAuth, (req, res) => {
  const bus = store.cleanBus(req.body);
  if (!bus) return res.status(400).json({ message: "Avtobus ma'lumotlari noto'g'ri" });
  const data = store.read();
  bus.id = store.nextId(data.buses);
  data.buses.push(bus);
  store.write(data);
  res.status(201).json(bus);
});

app.patch('/api/admin/buses/:id', adminAuth, (req, res) => {
  const data = store.read();
  const bus = data.buses.find((item) => item.id === toInt(req.params.id));
  const cleaned = store.cleanBus(req.body);
  if (!bus || !cleaned) return res.status(404).json({ message: "Avtobus topilmadi yoki ma'lumot noto'g'ri" });
  Object.assign(bus, cleaned);
  store.write(data);
  res.json(bus);
});

app.delete('/api/admin/buses/:id', adminAuth, (req, res) => {
  const id = toInt(req.params.id);
  const data = store.read();
  if (data.schedules.some((schedule) => schedule.busId === id)) return res.status(409).json({ message: 'Bu avtobusda reyslar bor' });
  data.buses = data.buses.filter((bus) => bus.id !== id);
  store.write(data);
  res.json({ ok: true });
});

app.get('/api/admin/schedules', adminAuth, (req, res) => {
  const data = store.read();
  res.json(data.schedules.map((schedule) => withDetails(data, schedule)).sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime)));
});

app.post('/api/admin/schedules', adminAuth, (req, res) => {
  const data = store.read();
  const schedule = store.cleanSchedule(req.body, data);
  if (!schedule) return res.status(400).json({ message: "Reys ma'lumotlari noto'g'ri" });
  schedule.id = store.nextId(data.schedules);
  data.schedules.push(schedule);
  store.write(data);
  res.status(201).json(withDetails(data, schedule));
});

app.patch('/api/admin/schedules/:id', adminAuth, (req, res) => {
  const data = store.read();
  const schedule = data.schedules.find((item) => item.id === toInt(req.params.id));
  const cleaned = store.cleanSchedule(req.body, data, schedule);
  if (!schedule || !cleaned) return res.status(404).json({ message: "Reys topilmadi yoki ma'lumot noto'g'ri" });
  Object.assign(schedule, cleaned);
  store.write(data);
  res.json(withDetails(data, schedule));
});

app.delete('/api/admin/schedules/:id', adminAuth, (req, res) => {
  const id = toInt(req.params.id);
  const data = store.read();
  if (data.bookings.some((booking) => booking.scheduleId === id)) return res.status(409).json({ message: 'Bu reysda bronlar bor' });
  data.schedules = data.schedules.filter((schedule) => schedule.id !== id);
  store.write(data);
  res.json({ ok: true });
});

app.get('/api/admin/users', adminAuth, (req, res) => {
  const data = store.read();
  res.json(data.users.map((user) => ({ ...publicUser(user), bookingsCount: data.bookings.filter((booking) => booking.userId === user.id).length })));
});

app.patch('/api/admin/users/:id', adminAuth, (req, res) => {
  const data = store.read();
  const user = data.users.find((item) => item.id === toInt(req.params.id));
  if (!user) return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
  user.isActive = Boolean(req.body.isActive);
  store.write(data);
  res.json(publicUser(user));
});

app.delete('/api/admin/users/:id', adminAuth, (req, res) => {
  const id = toInt(req.params.id);
  const data = store.read();
  if (data.bookings.some((booking) => booking.userId === id)) return res.status(409).json({ message: 'Bu foydalanuvchida bronlar bor' });
  data.users = data.users.filter((user) => user.id !== id);
  store.write(data);
  res.json({ ok: true });
});

app.get('/api/admin/payments', adminAuth, (req, res) => {
  const data = store.read();
  res.json(data.payments.slice().reverse().map((payment) => ({
    ...payment,
    booking: bookingDetails(data, data.bookings.find((booking) => booking.id === payment.bookingId) || {})
  })));
});

app.get('/api/admin/settings', adminAuth, (req, res) => {
  const data = store.read();
  res.json({ settings: data.settings, admin: { username: data.admin.username } });
});

app.patch('/api/admin/settings', adminAuth, (req, res) => {
  const data = store.read();
  data.settings.siteName = String(req.body.siteName || data.settings.siteName).trim();
  data.settings.phone = String(req.body.phone || data.settings.phone).trim();
  data.settings.email = String(req.body.email || data.settings.email).trim();
  const password = String(req.body.password || '');
  if (password) {
    if (password.length < 6) return res.status(400).json({ message: "Admin paroli kamida 6 ta belgidan iborat bo'lishi kerak" });
    data.admin.password = password;
  }
  store.write(data);
  res.json({ settings: data.settings, admin: { username: data.admin.username } });
});

app.get('/admin/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin', 'index.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

store.ensure();
app.listen(PORT, () => {
  console.log(`BiletUZ running at http://localhost:${PORT}`);
  console.log(`Admin panel: http://localhost:${PORT}/admin`);
});

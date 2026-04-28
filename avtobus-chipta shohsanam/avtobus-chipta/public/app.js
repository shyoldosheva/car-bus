const state = {
  token: localStorage.getItem('userToken') || '',
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  schedules: [],
  selectedSchedule: null,
  selectedSeat: null,
  selectedPayment: ''
};

const money = new Intl.NumberFormat('uz-UZ');
const dateTime = new Intl.DateTimeFormat('uz-UZ', { dateStyle: 'medium', timeStyle: 'short' });

function $(selector) {
  return document.querySelector(selector);
}

function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  return fetch(path, { ...options, headers }).then(async (response) => {
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const body = isJson ? await response.json() : null;
    if (!response.ok) throw new Error(body?.message || "So'rov bajarilmadi");
    return body;
  });
}

function toast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.remove('hidden');
  setTimeout(() => node.classList.add('hidden'), 3000);
}

function openModal(id) {
  $(`#${id}`).classList.remove('hidden');
}

function closeModal(id) {
  $(`#${id}`).classList.add('hidden');
}

function saveSession(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem('userToken', token);
  localStorage.setItem('user', JSON.stringify(user));
  renderAuth();
}

function logout() {
  state.token = '';
  state.user = null;
  localStorage.removeItem('userToken');
  localStorage.removeItem('user');
  $('#profileSection').classList.add('hidden');
  renderAuth();
  toast('Tizimdan chiqdingiz');
}

function renderAuth() {
  const box = $('#authActions');
  const ticketsBtn = $('#ticketsBtn');
  if (state.user) {
    ticketsBtn.classList.remove('hidden');
    box.innerHTML = `
      <span class="muted">${state.user.firstName}</span>
      <button class="ghost-button" id="logoutBtn" type="button">Chiqish</button>
    `;
    $('#logoutBtn').addEventListener('click', logout);
  } else {
    ticketsBtn.classList.add('hidden');
    box.innerHTML = '<button class="primary-button" id="openAuthBtn" type="button">Kirish</button>';
    $('#openAuthBtn').addEventListener('click', () => openModal('authModal'));
  }
}

function fillCities(cities) {
  const from = $('#fromCity');
  const to = $('#toCity');
  from.innerHTML = '';
  to.innerHTML = '';
  cities.forEach((city) => {
    from.add(new Option(city, city));
    to.add(new Option(city, city));
  });
  from.value = 'Toshkent';
  to.value = 'Samarqand';
}

async function loadMeta() {
  const meta = await api('/api/meta');
  fillCities(meta.cities);
  $('#footerContacts').textContent = `${meta.settings.phone} · ${meta.settings.email}`;
  $('#heroRoutes').textContent = meta.cities.length * (meta.cities.length - 1);
  const schedules = await api('/api/schedules?fromCity=Toshkent&toCity=Samarqand');
  $('#heroSchedules').textContent = '3000+';
  state.schedules = schedules.slice(0, 8);
  renderSchedules('Bugungi mashhur reyslar');
}

function sortedSchedules() {
  const sort = $('#sortSelect').value;
  return state.schedules.slice().sort((a, b) => {
    if (sort === 'price') return a.price - b.price;
    if (sort === 'seats') return b.availableSeats.length - a.availableSeats.length;
    return new Date(a.departureTime) - new Date(b.departureTime);
  });
}

function renderSchedules(title) {
  $('#resultsTitle').textContent = title;
  const grid = $('#scheduleGrid');
  const schedules = sortedSchedules();
  if (!schedules.length) {
    grid.innerHTML = `<div class="panel muted">Bu yo'nalish va sana uchun reys topilmadi.</div>`;
    return;
  }

  grid.innerHTML = schedules.map((schedule) => `
    <article class="schedule-card">
      <div>
        <div class="route-title">
          <span>${schedule.route.fromCity}</span>
          <span class="muted">-></span>
          <span>${schedule.route.toCity}</span>
        </div>
        <p class="muted">${schedule.bus.busName} · ${schedule.bus.busType} · ${schedule.route.distance} km</p>
      </div>
      <div>
        <span class="pill">${dateTime.format(new Date(schedule.departureTime))}</span>
        <p class="muted">Yetib kelish: ${dateTime.format(new Date(schedule.arrivalTime))}</p>
      </div>
      <div>
        <div class="price">${money.format(schedule.price)} so'm</div>
        <p class="muted">${schedule.availableSeats.length} ta bo'sh o'rin</p>
      </div>
      <button class="primary-button" data-book="${schedule.id}" type="button">Bron qilish</button>
    </article>
  `).join('');

  grid.querySelectorAll('[data-book]').forEach((button) => {
    button.addEventListener('click', () => openBooking(Number(button.dataset.book)));
  });
}

async function searchSchedules(event) {
  event?.preventDefault();
  const fromCity = encodeURIComponent($('#fromCity').value);
  const toCity = encodeURIComponent($('#toCity').value);
  const date = encodeURIComponent($('#travelDate').value);
  if (fromCity === toCity) {
    toast("Qayerdan va qayerga shaharlari bir xil bo'lmasin");
    return;
  }
  state.schedules = await api(`/api/schedules?fromCity=${fromCity}&toCity=${toCity}&date=${date}`);
  renderSchedules(`${$('#fromCity').value} -> ${$('#toCity').value}`);
  location.hash = '#routes';
}

function requireUser() {
  if (state.user) return true;
  openModal('authModal');
  toast('Bron qilish uchun tizimga kiring');
  return false;
}

async function openBooking(id) {
  if (!requireUser()) return;
  const schedule = await api(`/api/schedules/${id}`);
  state.selectedSchedule = schedule;
  state.selectedSeat = null;
  state.selectedPayment = '';

  $('#bookingContent').innerHTML = `
    <div class="booking-grid">
      <div>
        <p class="eyebrow">Bron qilish</p>
        <h2>${schedule.route.fromCity} -> ${schedule.route.toCity}</h2>
        <p class="muted">${schedule.bus.busName} · ${dateTime.format(new Date(schedule.departureTime))}</p>
        <div class="panel">
          <strong>${money.format(schedule.price)} so'm</strong>
          <p class="muted">${schedule.route.travelTime} · ${schedule.availableSeats.length} ta bo'sh o'rin</p>
        </div>
        <form class="stack" id="bookingForm">
          <label><span>Yo'lovchi</span><input id="passengerName" value="${state.user.firstName} ${state.user.lastName}" required></label>
          <label><span>Telefon</span><input id="passengerPhone" value="${state.user.phone || ''}" maxlength="9" required></label>
        </form>
      </div>
      <div class="stack">
        <div>
          <h3>O'rin tanlash</h3>
          <div class="seat-grid" id="seatGrid"></div>
        </div>
        <div>
          <h3>To'lov usuli</h3>
          <div class="payment-options" id="paymentOptions">
            <button class="payment-option" data-payment="click" type="button">Click</button>
            <button class="payment-option" data-payment="payme" type="button">Payme</button>
            <button class="payment-option" data-payment="card" type="button">Karta</button>
            <button class="payment-option" data-payment="cash" type="button">Naqd</button>
          </div>
        </div>
        <button class="primary-button" id="confirmBookingBtn" type="button">Bron va to'lovni tasdiqlash</button>
      </div>
    </div>
  `;

  renderSeats(schedule);
  $('#paymentOptions').querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => {
      state.selectedPayment = button.dataset.payment;
      $('#paymentOptions').querySelectorAll('button').forEach((item) => item.classList.remove('selected'));
      button.classList.add('selected');
    });
  });
  $('#confirmBookingBtn').addEventListener('click', confirmBooking);
  openModal('bookingModal');
}

function renderSeats(schedule) {
  const grid = $('#seatGrid');
  grid.innerHTML = '';
  for (let seat = 1; seat <= schedule.totalSeats; seat += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `seat ${schedule.availableSeats.includes(seat) ? '' : 'booked'}`;
    button.textContent = seat;
    button.disabled = !schedule.availableSeats.includes(seat);
    button.addEventListener('click', () => {
      state.selectedSeat = seat;
      grid.querySelectorAll('.seat').forEach((item) => item.classList.remove('selected'));
      button.classList.add('selected');
    });
    grid.appendChild(button);
  }
}

async function confirmBooking() {
  if (!state.selectedSeat) return toast("O'rin tanlang");
  if (!state.selectedPayment) return toast("To'lov usulini tanlang");
  const body = {
    scheduleId: state.selectedSchedule.id,
    seatNumber: state.selectedSeat,
    passengerName: $('#passengerName').value,
    passengerPhone: $('#passengerPhone').value,
    paymentMethod: state.selectedPayment
  };
  const booking = await api('/api/bookings', { method: 'POST', body: JSON.stringify(body) });
  closeModal('bookingModal');
  toast(`Bilet #${booking.id} rasmiylashtirildi`);
  await searchSchedules();
  await loadTickets();
}

async function loadTickets() {
  if (!state.user) return;
  const tickets = await api('/api/my/bookings');
  $('#profileSection').classList.remove('hidden');
  $('#profileFirstName').value = state.user.firstName;
  $('#profileLastName').value = state.user.lastName;
  $('#profileEmail').value = state.user.email;
  $('#profilePhone').value = state.user.phone || '';

  $('#ticketList').innerHTML = tickets.length ? tickets.map((ticket) => `
    <div class="ticket">
      <strong>Bilet #${ticket.id}: ${ticket.route?.fromCity || '-'} -> ${ticket.route?.toCity || '-'}</strong>
      <p class="muted">${ticket.schedule ? dateTime.format(new Date(ticket.schedule.departureTime)) : ''} · O'rin ${ticket.seatNumber}</p>
      <p>${money.format(ticket.totalPrice)} so'm · ${ticket.status}</p>
    </div>
  `).join('') : `<p class="muted">Hali biletlar yo'q.</p>`;
  location.hash = '#profileSection';
}

async function login(event) {
  event.preventDefault();
  const response = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: $('#loginEmail').value, password: $('#loginPassword').value })
  });
  saveSession(response.token, response.user);
  closeModal('authModal');
  toast('Tizimga kirdingiz');
}

async function register(event) {
  event.preventDefault();
  const response = await api('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      firstName: $('#regFirstName').value,
      lastName: $('#regLastName').value,
      email: $('#regEmail').value,
      phone: $('#regPhone').value,
      password: $('#regPassword').value
    })
  });
  saveSession(response.token, response.user);
  closeModal('authModal');
  toast("Ro'yxatdan o'tdingiz");
}

async function saveProfile(event) {
  event.preventDefault();
  const response = await api('/api/me', {
    method: 'PATCH',
    body: JSON.stringify({
      firstName: $('#profileFirstName').value,
      lastName: $('#profileLastName').value,
      phone: $('#profilePhone').value
    })
  });
  state.user = response.user;
  localStorage.setItem('user', JSON.stringify(response.user));
  renderAuth();
  toast('Profil saqlandi');
}

function bind() {
  const today = new Date().toISOString().slice(0, 10);
  $('#travelDate').min = today;
  $('#travelDate').value = today;
  $('#searchForm').addEventListener('submit', searchSchedules);
  $('#sortSelect').addEventListener('change', () => renderSchedules($('#resultsTitle').textContent));
  $('#loginForm').addEventListener('submit', login);
  $('#registerForm').addEventListener('submit', register);
  $('#profileForm').addEventListener('submit', saveProfile);
  $('#ticketsBtn').addEventListener('click', loadTickets);
  $('#quickTicketsBtn').addEventListener('click', () => state.user ? loadTickets() : openModal('authModal'));
  document.querySelectorAll('[data-close]').forEach((button) => {
    button.addEventListener('click', () => closeModal(button.dataset.close));
  });
  document.querySelectorAll('[data-auth-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-auth-tab]').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      $('#loginForm').classList.toggle('hidden', button.dataset.authTab !== 'login');
      $('#registerForm').classList.toggle('hidden', button.dataset.authTab !== 'register');
    });
  });
  ['#regPhone', '#profilePhone', '#passengerPhone'].forEach((selector) => {
    document.addEventListener('input', (event) => {
      if (event.target.matches(selector)) event.target.value = event.target.value.replace(/\D/g, '').slice(0, 9);
    });
  });
}

bind();
renderAuth();
loadMeta().catch((error) => toast(error.message));

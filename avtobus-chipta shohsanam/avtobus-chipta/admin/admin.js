const state = {
  token: localStorage.getItem('adminToken') || '',
  section: 'dashboard',
  routes: [],
  buses: []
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
    const body = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null;
    if (!response.ok) throw new Error(body?.message || 'Sorov bajarilmadi');
    return body;
  });
}

function toast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.remove('hidden');
  setTimeout(() => node.classList.add('hidden'), 3200);
}

function badge(value) {
  const type = value === 'confirmed' || value === 'completed' || value === 'active' ? 'success' : value === 'cancelled' || value === false ? 'danger' : 'warning';
  return `<span class="badge ${type}">${value}</span>`;
}

function showApp() {
  $('#loginScreen').classList.add('hidden');
  $('#adminApp').classList.remove('hidden');
  loadSection('dashboard').catch((error) => toast(error.message));
}

function logout() {
  localStorage.removeItem('adminToken');
  state.token = '';
  $('#adminApp').classList.add('hidden');
  $('#loginScreen').classList.remove('hidden');
}

async function login(event) {
  event.preventDefault();
  const response = await api('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ username: $('#adminUsername').value, password: $('#adminPassword').value })
  });
  state.token = response.token;
  localStorage.setItem('adminToken', response.token);
  showApp();
}

function setSection(section) {
  state.section = section;
  document.querySelectorAll('#adminNav button').forEach((button) => button.classList.toggle('active', button.dataset.section === section));
  document.querySelectorAll('.section').forEach((node) => node.classList.toggle('active', node.id === section));
  $('#pageTitle').textContent = {
    dashboard: 'Dashboard',
    bookings: 'Bronlar',
    schedules: 'Reyslar',
    routes: "Yo'nalishlar",
    buses: 'Avtobuslar',
    users: 'Foydalanuvchilar',
    payments: "To'lovlar",
    settings: 'Sozlamalar'
  }[section];
}

async function loadLookups() {
  const [routes, buses] = await Promise.all([api('/api/admin/routes'), api('/api/admin/buses')]);
  state.routes = routes;
  state.buses = buses;
}

async function loadSection(section = state.section) {
  setSection(section);
  if (['schedules', 'routes', 'buses'].includes(section)) await loadLookups();
  const loaders = {
    dashboard: renderDashboard,
    bookings: renderBookings,
    schedules: renderSchedules,
    routes: renderRoutes,
    buses: renderBuses,
    users: renderUsers,
    payments: renderPayments,
    settings: renderSettings
  };
  await loaders[section]();
}

function table(headers, rows) {
  return `
    <div class="table-card">
      <div class="table-wrap">
        <table>
          <thead><tr>${headers.map((header) => `<th>${header}</th>`).join('')}</tr></thead>
          <tbody>${rows.length ? rows.join('') : `<tr><td colspan="${headers.length}" class="muted">Ma'lumot yo'q</td></tr>`}</tbody>
        </table>
      </div>
    </div>
  `;
}

async function renderDashboard() {
  const data = await api('/api/admin/summary');
  const stats = data.stats;
  const max = Math.max(1, ...data.last7Days.map((item) => item.bookings));
  $('#dashboard').innerHTML = `
    <div class="stats-grid">
      <div class="stat-card"><span>Bronlar</span><strong>${stats.bookings}</strong></div>
      <div class="stat-card"><span>Foydalanuvchilar</span><strong>${stats.users}</strong></div>
      <div class="stat-card"><span>Daromad</span><strong>${money.format(stats.revenue)}</strong></div>
      <div class="stat-card"><span>Reyslar</span><strong>${stats.schedules}</strong></div>
    </div>
    <div class="dashboard-grid">
      <div class="card">
        <h3>So'nggi bronlar</h3>
        ${table(['ID', "Yo'lovchi", "Yo'nalish", 'Sana', 'Holat'], data.recentBookings.map((booking) => `
          <tr>
            <td>#${booking.id}</td>
            <td>${booking.passengerName}</td>
            <td>${booking.route?.fromCity || '-'} -> ${booking.route?.toCity || '-'}</td>
            <td>${new Date(booking.bookingDate).toLocaleDateString('uz-UZ')}</td>
            <td>${badge(booking.status)}</td>
          </tr>
        `))}
      </div>
      <div class="card">
        <h3>7 kunlik bronlar</h3>
        <div class="bars">
          ${data.last7Days.map((item) => `
            <div class="bar">
              <span>${item.date.slice(5)}</span>
              <span><i style="--w:${(item.bookings / max) * 100}%"></i></span>
              <b>${item.bookings}</b>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

async function renderBookings() {
  const bookings = await api('/api/admin/bookings');
  $('#bookings').innerHTML = `
    <div class="section-header"><h2>Bronlar</h2></div>
    ${table(['ID', "Yo'lovchi", "Yo'nalish", "O'rin", 'Summa', 'Sana', 'Holat', 'Harakat'], bookings.map((booking) => `
      <tr>
        <td>#${booking.id}</td>
        <td>${booking.passengerName}<br><span class="muted">${booking.passengerPhone}</span></td>
        <td>${booking.route?.fromCity || '-'} -> ${booking.route?.toCity || '-'}</td>
        <td>${booking.seatNumber}</td>
        <td>${money.format(booking.totalPrice)} so'm</td>
        <td>${new Date(booking.bookingDate).toLocaleDateString('uz-UZ')}</td>
        <td>${badge(booking.status)}</td>
        <td class="row-actions">
          <button class="small-button" data-booking-status="${booking.id}">Status</button>
          <button class="small-button" data-delete-booking="${booking.id}">O'chirish</button>
        </td>
      </tr>
    `))}
  `;
  bindBookingActions();
}

function bindBookingActions() {
  document.querySelectorAll('[data-booking-status]').forEach((button) => {
    button.addEventListener('click', () => openStatusModal(Number(button.dataset.bookingStatus)));
  });
  document.querySelectorAll('[data-delete-booking]').forEach((button) => {
    button.addEventListener('click', () => removeItem(`/api/admin/bookings/${button.dataset.deleteBooking}`, 'Bron o\'chirildi'));
  });
}

async function renderSchedules() {
  const schedules = await api('/api/admin/schedules');
  $('#schedules').innerHTML = `
    <div class="section-header">
      <h2>Reyslar</h2>
      <button class="primary-button" id="addScheduleBtn" type="button">Yangi reys</button>
    </div>
    ${table(['ID', "Yo'nalish", 'Avtobus', 'Ketish', 'Narx', "Bo'sh", 'Holat', 'Harakat'], schedules.map((schedule) => `
      <tr>
        <td>#${schedule.id}</td>
        <td>${schedule.route?.fromCity || '-'} -> ${schedule.route?.toCity || '-'}</td>
        <td>${schedule.bus?.busName || '-'}</td>
        <td>${dateTime.format(new Date(schedule.departureTime))}</td>
        <td>${money.format(schedule.price)} so'm</td>
        <td>${schedule.availableSeats.length}/${schedule.totalSeats}</td>
        <td>${badge(schedule.status)}</td>
        <td class="row-actions">
          <button class="small-button" data-edit-schedule="${schedule.id}">Tahrirlash</button>
          <button class="small-button" data-delete-schedule="${schedule.id}">O'chirish</button>
        </td>
      </tr>
    `))}
  `;
  $('#addScheduleBtn').addEventListener('click', () => openScheduleForm());
  document.querySelectorAll('[data-edit-schedule]').forEach((button) => button.addEventListener('click', () => openScheduleForm(Number(button.dataset.editSchedule), schedules)));
  document.querySelectorAll('[data-delete-schedule]').forEach((button) => button.addEventListener('click', () => removeItem(`/api/admin/schedules/${button.dataset.deleteSchedule}`, 'Reys o\'chirildi')));
}

async function renderRoutes() {
  const routes = await api('/api/admin/routes');
  $('#routes').innerHTML = `
    <div class="section-header">
      <h2>Yo'nalishlar</h2>
      <button class="primary-button" id="addRouteBtn" type="button">Yangi yo'nalish</button>
    </div>
    ${table(['ID', 'Qayerdan', 'Qayerga', 'Masofa', 'Vaqt', 'Narx', 'Harakat'], routes.map((route) => `
      <tr>
        <td>#${route.id}</td>
        <td>${route.fromCity}</td>
        <td>${route.toCity}</td>
        <td>${route.distance} km</td>
        <td>${route.travelTime}</td>
        <td>${money.format(route.price)} so'm</td>
        <td class="row-actions">
          <button class="small-button" data-edit-route="${route.id}">Tahrirlash</button>
          <button class="small-button" data-delete-route="${route.id}">O'chirish</button>
        </td>
      </tr>
    `))}
  `;
  $('#addRouteBtn').addEventListener('click', () => openRouteForm());
  document.querySelectorAll('[data-edit-route]').forEach((button) => button.addEventListener('click', () => openRouteForm(Number(button.dataset.editRoute), routes)));
  document.querySelectorAll('[data-delete-route]').forEach((button) => button.addEventListener('click', () => removeItem(`/api/admin/routes/${button.dataset.deleteRoute}`, 'Yo\'nalish o\'chirildi')));
}

async function renderBuses() {
  const buses = await api('/api/admin/buses');
  $('#buses').innerHTML = `
    <div class="section-header">
      <h2>Avtobuslar</h2>
      <button class="primary-button" id="addBusBtn" type="button">Yangi avtobus</button>
    </div>
    ${table(['ID', 'Raqam', 'Nomi', "O'rin", 'Turi', 'Qulayliklar', 'Harakat'], buses.map((bus) => `
      <tr>
        <td>#${bus.id}</td>
        <td>${bus.busNumber}</td>
        <td>${bus.busName}</td>
        <td>${bus.totalSeats}</td>
        <td>${bus.busType}</td>
        <td>${bus.amenities.join(', ') || '-'}</td>
        <td class="row-actions">
          <button class="small-button" data-edit-bus="${bus.id}">Tahrirlash</button>
          <button class="small-button" data-delete-bus="${bus.id}">O'chirish</button>
        </td>
      </tr>
    `))}
  `;
  $('#addBusBtn').addEventListener('click', () => openBusForm());
  document.querySelectorAll('[data-edit-bus]').forEach((button) => button.addEventListener('click', () => openBusForm(Number(button.dataset.editBus), buses)));
  document.querySelectorAll('[data-delete-bus]').forEach((button) => button.addEventListener('click', () => removeItem(`/api/admin/buses/${button.dataset.deleteBus}`, 'Avtobus o\'chirildi')));
}

async function renderUsers() {
  const users = await api('/api/admin/users');
  $('#users').innerHTML = `
    <div class="section-header"><h2>Foydalanuvchilar</h2></div>
    ${table(['ID', 'Ism', 'Email', 'Telefon', 'Bronlar', 'Holat', 'Harakat'], users.map((user) => `
      <tr>
        <td>#${user.id}</td>
        <td>${user.firstName} ${user.lastName}</td>
        <td>${user.email}</td>
        <td>${user.phone}</td>
        <td>${user.bookingsCount}</td>
        <td>${badge(user.isActive ? 'active' : false)}</td>
        <td class="row-actions">
          <button class="small-button" data-toggle-user="${user.id}" data-active="${user.isActive}">${user.isActive ? 'Bloklash' : 'Aktivlash'}</button>
          <button class="small-button" data-delete-user="${user.id}">O'chirish</button>
        </td>
      </tr>
    `))}
  `;
  document.querySelectorAll('[data-toggle-user]').forEach((button) => {
    button.addEventListener('click', async () => {
      await api(`/api/admin/users/${button.dataset.toggleUser}`, { method: 'PATCH', body: JSON.stringify({ isActive: button.dataset.active !== 'true' }) });
      toast('Foydalanuvchi yangilandi');
      renderUsers().catch((error) => toast(error.message));
    });
  });
  document.querySelectorAll('[data-delete-user]').forEach((button) => button.addEventListener('click', () => removeItem(`/api/admin/users/${button.dataset.deleteUser}`, 'Foydalanuvchi o\'chirildi')));
}

async function renderPayments() {
  const payments = await api('/api/admin/payments');
  $('#payments').innerHTML = `
    <div class="section-header"><h2>To'lovlar</h2></div>
    ${table(['ID', 'Bilet', "Yo'lovchi", 'Summa', 'Usul', 'Sana', 'Holat'], payments.map((payment) => `
      <tr>
        <td>#${payment.id}</td>
        <td>#${payment.bookingId}</td>
        <td>${payment.booking?.passengerName || '-'}</td>
        <td>${money.format(payment.amount)} so'm</td>
        <td>${payment.paymentMethod}</td>
        <td>${new Date(payment.paymentDate).toLocaleDateString('uz-UZ')}</td>
        <td>${badge(payment.status)}</td>
      </tr>
    `))}
  `;
}

async function renderSettings() {
  const data = await api('/api/admin/settings');
  $('#settings').innerHTML = `
    <div class="section-header"><h2>Sozlamalar</h2></div>
    <form class="card form-grid" id="settingsForm">
      <label><span>Admin login</span><input value="${data.admin.username}" disabled></label>
      <label><span>Yangi parol</span><input id="settingPassword" type="password" placeholder="O'zgartirish uchun"></label>
      <label><span>Sayt nomi</span><input id="settingSiteName" value="${data.settings.siteName}" required></label>
      <label><span>Telefon</span><input id="settingPhone" value="${data.settings.phone}" required></label>
      <label class="full"><span>Email</span><input id="settingEmail" value="${data.settings.email}" required></label>
      <button class="primary-button" type="submit">Saqlash</button>
    </form>
  `;
  $('#settingsForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    await api('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        siteName: $('#settingSiteName').value,
        phone: $('#settingPhone').value,
        email: $('#settingEmail').value,
        password: $('#settingPassword').value
      })
    });
    toast('Sozlamalar saqlandi');
    renderSettings().catch((error) => toast(error.message));
  });
}

function openModal(html) {
  $('#modalContent').innerHTML = html;
  $('#modal').classList.remove('hidden');
}

function closeModal() {
  $('#modal').classList.add('hidden');
}

function localValue(iso) {
  return new Date(iso).toISOString().slice(0, 16);
}

function routeOptions(selected) {
  return state.routes.map((route) => `<option value="${route.id}" ${route.id === selected ? 'selected' : ''}>${route.fromCity} -> ${route.toCity}</option>`).join('');
}

function busOptions(selected) {
  return state.buses.map((bus) => `<option value="${bus.id}" ${bus.id === selected ? 'selected' : ''}>${bus.busName} (${bus.busNumber})</option>`).join('');
}

function openScheduleForm(id = null, items = []) {
  const item = items.find((schedule) => schedule.id === id) || {};
  const tomorrow = new Date(Date.now() + 86400000);
  tomorrow.setHours(9, 0, 0, 0);
  const arrival = new Date(tomorrow.getTime() + 4 * 3600000);
  openModal(`
    <h2>${id ? 'Reysni tahrirlash' : 'Yangi reys'}</h2>
    <form class="form-grid" id="entityForm">
      <label><span>Yo'nalish</span><select id="routeId">${routeOptions(item.routeId)}</select></label>
      <label><span>Avtobus</span><select id="busId">${busOptions(item.busId)}</select></label>
      <label><span>Ketish</span><input id="departureTime" type="datetime-local" value="${item.departureTime ? localValue(item.departureTime) : localValue(tomorrow.toISOString())}" required></label>
      <label><span>Yetib kelish</span><input id="arrivalTime" type="datetime-local" value="${item.arrivalTime ? localValue(item.arrivalTime) : localValue(arrival.toISOString())}" required></label>
      <label><span>Narx</span><input id="price" type="number" value="${item.price || 50000}" required></label>
      <label><span>Holat</span><select id="status"><option value="active">active</option><option value="cancelled" ${item.status === 'cancelled' ? 'selected' : ''}>cancelled</option></select></label>
      <button class="primary-button" type="submit">Saqlash</button>
    </form>
  `);
  $('#entityForm').addEventListener('submit', (event) => saveSchedule(event, id));
}

async function saveSchedule(event, id) {
  event.preventDefault();
  await api(id ? `/api/admin/schedules/${id}` : '/api/admin/schedules', {
    method: id ? 'PATCH' : 'POST',
    body: JSON.stringify({
      routeId: $('#routeId').value,
      busId: $('#busId').value,
      departureTime: $('#departureTime').value,
      arrivalTime: $('#arrivalTime').value,
      price: $('#price').value,
      status: $('#status').value
    })
  });
  closeModal();
  toast('Reys saqlandi');
  loadSection('schedules').catch((error) => toast(error.message));
}

function openRouteForm(id = null, items = []) {
  const item = items.find((route) => route.id === id) || {};
  openModal(`
    <h2>${id ? "Yo'nalishni tahrirlash" : "Yangi yo'nalish"}</h2>
    <form class="form-grid" id="entityForm">
      <label><span>Qayerdan</span><input id="fromCity" value="${item.fromCity || ''}" required></label>
      <label><span>Qayerga</span><input id="toCity" value="${item.toCity || ''}" required></label>
      <label><span>Masofa, km</span><input id="distance" type="number" value="${item.distance || ''}" required></label>
      <label><span>Vaqt</span><input id="travelTime" value="${item.travelTime || '4 soat'}" required></label>
      <label class="full"><span>Narx</span><input id="price" type="number" value="${item.price || ''}" required></label>
      <button class="primary-button" type="submit">Saqlash</button>
    </form>
  `);
  $('#entityForm').addEventListener('submit', (event) => saveRoute(event, id));
}

async function saveRoute(event, id) {
  event.preventDefault();
  await api(id ? `/api/admin/routes/${id}` : '/api/admin/routes', {
    method: id ? 'PATCH' : 'POST',
    body: JSON.stringify({
      fromCity: $('#fromCity').value,
      toCity: $('#toCity').value,
      distance: $('#distance').value,
      travelTime: $('#travelTime').value,
      price: $('#price').value
    })
  });
  closeModal();
  toast("Yo'nalish saqlandi");
  loadSection('routes').catch((error) => toast(error.message));
}

function openBusForm(id = null, items = []) {
  const item = items.find((bus) => bus.id === id) || {};
  openModal(`
    <h2>${id ? 'Avtobusni tahrirlash' : 'Yangi avtobus'}</h2>
    <form class="form-grid" id="entityForm">
      <label><span>Raqam</span><input id="busNumber" value="${item.busNumber || ''}" required></label>
      <label><span>Nomi</span><input id="busName" value="${item.busName || ''}" required></label>
      <label><span>O'rinlar</span><input id="totalSeats" type="number" min="8" max="80" value="${item.totalSeats || 40}" required></label>
      <label><span>Turi</span><select id="busType">
        ${['standard', 'comfort', 'luxury', 'vip'].map((type) => `<option value="${type}" ${item.busType === type ? 'selected' : ''}>${type}</option>`).join('')}
      </select></label>
      <label class="full"><span>Qulayliklar (vergul bilan)</span><input id="amenities" value="${(item.amenities || []).join(', ')}"></label>
      <button class="primary-button" type="submit">Saqlash</button>
    </form>
  `);
  $('#entityForm').addEventListener('submit', (event) => saveBus(event, id));
}

async function saveBus(event, id) {
  event.preventDefault();
  await api(id ? `/api/admin/buses/${id}` : '/api/admin/buses', {
    method: id ? 'PATCH' : 'POST',
    body: JSON.stringify({
      busNumber: $('#busNumber').value,
      busName: $('#busName').value,
      totalSeats: $('#totalSeats').value,
      busType: $('#busType').value,
      amenities: $('#amenities').value.split(',').map((item) => item.trim()).filter(Boolean)
    })
  });
  closeModal();
  toast('Avtobus saqlandi');
  loadSection('buses').catch((error) => toast(error.message));
}

function openStatusModal(id) {
  openModal(`
    <h2>Bron statusi</h2>
    <form class="form-grid" id="statusForm">
      <label class="full"><span>Status</span><select id="bookingStatus">
        <option value="pending">pending</option>
        <option value="confirmed">confirmed</option>
        <option value="cancelled">cancelled</option>
      </select></label>
      <button class="primary-button" type="submit">Saqlash</button>
    </form>
  `);
  $('#statusForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    await api(`/api/admin/bookings/${id}`, { method: 'PATCH', body: JSON.stringify({ status: $('#bookingStatus').value }) });
    closeModal();
    toast('Bron yangilandi');
    loadSection('bookings').catch((error) => toast(error.message));
  });
}

async function removeItem(path, message) {
  if (!confirm('O\'chirishni tasdiqlaysizmi?')) return;
  await api(path, { method: 'DELETE' });
  toast(message);
  loadSection().catch((error) => toast(error.message));
}

function bind() {
  $('#adminLoginForm').addEventListener('submit', (event) => login(event).catch((error) => toast(error.message)));
  $('#logoutBtn').addEventListener('click', logout);
  $('#refreshBtn').addEventListener('click', () => loadSection().catch((error) => toast(error.message)));
  $('#closeModalBtn').addEventListener('click', closeModal);
  $('#adminNav').addEventListener('click', (event) => {
    const button = event.target.closest('[data-section]');
    if (button) loadSection(button.dataset.section).catch((error) => toast(error.message));
  });
}

bind();
if (state.token) showApp();

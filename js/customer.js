/* ============================================
   BestBuddies Pet Grooming - Customer Dashboard
   ============================================ */

// Load customer dashboard
function loadCustomerDashboard() {
  // Check if user is logged in
  if (!requireLogin()) {
    return;
  }

  const user = getCurrentUser();
  
  // Update welcome message
  const welcomeElement = document.getElementById('welcomeName');
  if (welcomeElement) {
    welcomeElement.textContent = user.name;
  }

  // Load quick stats
  loadQuickStats();

  // Load user bookings
  loadUserBookings();
}

// Load quick stats
function loadQuickStats() {
  const bookings = getUserBookings();
  const totalBookings = bookings.length;
  const pendingBookings = bookings.filter(b => b.status === 'pending').length;
  const confirmedBookings = bookings.filter(b => b.status === 'confirmed').length;
  const upcomingBookings = bookings.filter(b => {
    if (b.status === 'cancelled') return false;
    const bookingDate = new Date(b.date + ' ' + b.time);
    return bookingDate >= new Date();
  }).length;

  const statsContainer = document.getElementById('quickStats');
  if (statsContainer) {
    statsContainer.innerHTML = `
      <div class="stat-card" style="background: linear-gradient(135deg, rgba(168, 85, 247, 0.1), rgba(236, 72, 153, 0.1));">
        <div style="font-size: 2rem; margin-bottom: 0.5rem;">📅</div>
        <div class="stat-value" style="font-size: 2rem;">${totalBookings}</div>
        <div class="stat-label">Total Bookings</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(168, 85, 247, 0.1));">
        <div style="font-size: 2rem; margin-bottom: 0.5rem;">⏳</div>
        <div class="stat-value" style="font-size: 2rem; color: #f59e0b;">${pendingBookings}</div>
        <div class="stat-label">Pending</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(59, 130, 246, 0.1));">
        <div style="font-size: 2rem; margin-bottom: 0.5rem;">✅</div>
        <div class="stat-value" style="font-size: 2rem; color: #10b981;">${confirmedBookings}</div>
        <div class="stat-label">Confirmed</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, rgba(236, 72, 153, 0.1), rgba(168, 85, 247, 0.1));">
        <div style="font-size: 2rem; margin-bottom: 0.5rem;">🔜</div>
        <div class="stat-value" style="font-size: 2rem; color: var(--purple);">${upcomingBookings}</div>
        <div class="stat-label">Upcoming</div>
      </div>
    `;
  }
}

// Get bookings for current user
function getUserBookings() {
  const user = getCurrentUser();
  if (!user) return [];

  const allBookings = getBookings();
  return allBookings
    .filter(booking => booking.userId === user.id)
    .sort((a, b) => {
      // Sort by date and time, newest first
      const dateA = new Date(a.date + ' ' + a.time);
      const dateB = new Date(b.date + ' ' + b.time);
      return dateB - dateA;
    });
}

// Load and render user bookings
function loadUserBookings() {
  const bookings = getUserBookings();
  const container = document.getElementById('bookingsContainer');
  
  if (!container) return;

  if (bookings.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 4rem 2rem;">
        <div style="font-size: 5rem; margin-bottom: 1rem; opacity: 0.5;">🐾</div>
        <h3 style="margin-bottom: 1rem; color: var(--gray-700);">No Bookings Yet</h3>
        <p style="color: var(--gray-600); margin-bottom: 2rem;">
          Start booking your pet's grooming appointment today!
        </p>
        <a href="booking.html" class="btn btn-primary btn-lg">Book Your First Appointment</a>
      </div>
    `;
    return;
  }

  // Update calendar
  renderCustomerCalendar(bookings);

  // Render bookings as cards
  container.innerHTML = bookings.map(booking => {
    const statusClass = booking.status === 'confirmed' 
      ? 'badge-confirmed' 
      : booking.status === 'cancelled' 
      ? 'badge-cancelled' 
      : 'badge-pending';

    const petEmoji = booking.petType === 'dog' ? '🐕' : '🐈';
    const appointmentDate = new Date(booking.date + ' ' + booking.time);
    const isUpcoming = booking.status !== 'cancelled' && appointmentDate >= new Date();
    const isPast = appointmentDate < new Date();
    const canEdit = booking.status !== 'cancelled' && appointmentDate >= new Date();

    return `
      <div class="card" style="margin-bottom: 1.5rem; transition: all 0.3s ease;">
        <div style="display: grid; grid-template-columns: auto 1fr auto; gap: 1.5rem; align-items: center;">
          <div style="font-size: 3rem; text-align: center;">
            ${petEmoji}
          </div>
          <div style="flex: 1;">
            <h3 style="margin-bottom: 0.5rem; color: var(--gray-900);">
              ${escapeHtml(booking.petName)}
            </h3>
            <p style="color: var(--gray-600); margin-bottom: 0.5rem;">
              <strong>Package:</strong> ${escapeHtml(booking.packageName)}
            </p>
            <p style="color: var(--gray-600); margin-bottom: 0.5rem;">
              <strong>Date:</strong> ${formatDate(booking.date)} at ${formatTime(booking.time)}
            </p>
            <p style="color: var(--gray-500); font-size: 0.875rem;">
              ${isUpcoming ? '🔜 Upcoming' : isPast ? '✅ Completed' : ''}
            </p>
          </div>
          <div style="text-align: right;">
            <span class="badge ${statusClass}" style="font-size: 0.875rem; padding: 0.5rem 1rem;">
              ${escapeHtml(booking.status)}
            </span>
            ${canEdit ? `
              <div style="margin-top:0.75rem;">
                <button class="btn btn-outline btn-sm" onclick="openBookingEditModal('${booking.id}')">
                  Edit Booking
                </button>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderCustomerCalendar(bookings) {
  const calendarContainer = document.getElementById('customerCalendar');
  if (!calendarContainer) return;
  const dataset = buildCalendarDataset(bookings, []);
  renderMegaCalendar('customerCalendar', dataset);
}

function openBookingEditModal(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const appointmentDate = new Date(booking.date + ' ' + booking.time);
  if (appointmentDate < new Date() || booking.status === 'cancelled') {
    alert('Only upcoming bookings can be edited.');
    return;
  }

  const packages = getPackages().filter(pkg => pkg.type === booking.petType);
  const timeSlots = Array.isArray(STANDARD_TIME_SLOTS) ? STANDARD_TIME_SLOTS : ['9am','10am','11am','12pm','1pm','2pm','3pm','4pm','5pm'];

  const packageOptions = packages.map(pkg => `
    <option value="${pkg.id}" ${booking.packageId === pkg.id ? 'selected' : ''}>${pkg.name} • $${pkg.price}</option>
  `).join('');

  const timeOptions = timeSlots.map(slot => `
    <option value="${slot}" ${booking.time === slot ? 'selected' : ''}>${slot}</option>
  `).join('');

  showModal(`
    <h3>Update Booking</h3>
    <form id="customerEditForm" onsubmit="handleCustomerEditSubmit(event, '${booking.id}')">
      <div class="form-group">
        <label class="form-label">Pet Name</label>
        <input class="form-input" value="${escapeHtml(booking.petName)}" readonly>
      </div>
      <div class="form-group">
        <label class="form-label">Owner</label>
        <input class="form-input" value="${escapeHtml(booking.customerName)}" readonly>
      </div>
      <div class="form-group">
        <label class="form-label">Phone</label>
        <input class="form-input" value="${escapeHtml(booking.phone)}" readonly>
      </div>
      <div class="form-group">
        <label class="form-label" for="customerEditDate">New Date</label>
        <input type="date" id="customerEditDate" class="calendar-input" value="${booking.date}" min="${getMinDate()}" required>
      </div>
      <div class="form-group">
        <label class="form-label" for="customerEditTime">New Time</label>
        <select id="customerEditTime" class="form-select" required>${timeOptions}</select>
      </div>
      <div class="form-group">
        <label class="form-label" for="customerEditPackage">Service</label>
        <select id="customerEditPackage" class="form-select" required>${packageOptions}</select>
      </div>
      <div class="form-group">
        <label class="form-label" for="customerEditNote">Message to admin</label>
        <textarea id="customerEditNote" class="form-input" rows="3" placeholder="Optional note for the admin team"></textarea>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" type="submit">Submit Changes</button>
        <button class="btn btn-outline" type="button" onclick="closeModal()">Cancel</button>
      </div>
    </form>
  `);
}

function handleCustomerEditSubmit(event, bookingId) {
  event.preventDefault();
  const dateInput = document.getElementById('customerEditDate');
  const timeInput = document.getElementById('customerEditTime');
  const packageInput = document.getElementById('customerEditPackage');
  const noteInput = document.getElementById('customerEditNote');

  const newDate = dateInput?.value;
  const newTime = timeInput?.value;
  const newPackageId = packageInput?.value;
  if (!newDate || !newTime || !newPackageId) {
    alert('Please complete the editable fields.');
    return;
  }

  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const packages = getPackages();
  const selectedPackage = packages.find(pkg => pkg.id === newPackageId);

  booking.date = newDate;
  booking.time = newTime;
  booking.packageId = newPackageId;
  booking.packageName = selectedPackage ? selectedPackage.name : booking.packageName;
  booking.status = 'pending';

  saveBookings(bookings);
  logBookingHistory({
    bookingId,
    action: 'customer_edit',
    message: `Customer requested ${formatDate(newDate)} at ${formatTime(newTime)} (${selectedPackage ? selectedPackage.name : 'same service'})`,
    actor: 'customer',
    note: noteInput?.value?.trim() || ''
  });

  closeModal();
  loadUserBookings();
  alert('Update submitted! We will review and confirm shortly.');
}

function showModal(content) {
  const modalRoot = document.getElementById('modalRoot');
  if (!modalRoot) return;
  modalRoot.innerHTML = `
    <div class="modal-overlay">
      <div class="modal">
        <button class="modal-close" onclick="closeModal()">×</button>
        ${content}
      </div>
    </div>
  `;
}

function closeModal() {
  const modalRoot = document.getElementById('modalRoot');
  if (modalRoot) {
    modalRoot.innerHTML = '';
  }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  if (document.getElementById('customerDashboard')) {
    loadCustomerDashboard();
  }
});

window.openBookingEditModal = openBookingEditModal;
window.handleCustomerEditSubmit = handleCustomerEditSubmit;
window.closeModal = closeModal;

/* ============================================
   BestBuddies Pet Grooming - Admin Dashboard
   ============================================ */

let currentView = 'overview';
const adminState = {
  recentPage: 1,
  recentPageSize: 5,
  recentData: []
};

// Initialize admin dashboard
function initAdminDashboard() {
  // Check if user is admin
  if (!requireAdmin()) {
    return;
  }

  // Setup sidebar navigation
  setupSidebarNavigation();

  // Load overview by default
  loadOverview();
}

// Setup sidebar navigation
function setupSidebarNavigation() {
  const menuItems = document.querySelectorAll('.sidebar-menu a');
  menuItems.forEach(item => {
    item.addEventListener('click', function(e) {
      e.preventDefault();
      const view = this.dataset.view;
      if (view) {
        switchView(view);
      }
    });
  });
}

// Switch view
function switchView(view) {
  currentView = view;

  // Hide all views
  document.getElementById('overviewView').style.display = 'none';
  document.getElementById('pendingView').style.display = 'none';
  document.getElementById('confirmedView').style.display = 'none';
  document.getElementById('calendarView').style.display = 'none';
  document.getElementById('customersView').style.display = 'none';
  document.getElementById('staffAbsencesView').style.display = 'none';
  document.getElementById('historyView').style.display = 'none';

  // Update active menu item
  document.querySelectorAll('.sidebar-menu a').forEach(item => {
    if (item.dataset.view === view) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Show and load appropriate view
  switch(view) {
    case 'overview':
      document.getElementById('overviewView').style.display = 'block';
      loadOverview();
      break;
    case 'pending':
      document.getElementById('pendingView').style.display = 'block';
      loadPendingBookings();
      break;
    case 'confirmed':
      document.getElementById('confirmedView').style.display = 'block';
      loadConfirmedBookings();
      break;
    case 'calendar':
      document.getElementById('calendarView').style.display = 'block';
      loadCalendarView();
      break;
    case 'customers':
      document.getElementById('customersView').style.display = 'block';
      loadCustomerManagement();
      break;
    case 'staffAbsences':
      document.getElementById('staffAbsencesView').style.display = 'block';
      loadStaffAbsencesView();
      break;
    case 'history':
      document.getElementById('historyView').style.display = 'block';
      renderBookingHistory();
      break;
  }
}

// Load overview
function loadOverview() {
  const bookings = getBookings();
  const absences = getStaffAbsences();
  const users = getUsers();
  const customers = users.filter(u => u.role === 'customer');

  const totalBookings = bookings.length;
  const pendingBookings = bookings.filter(b => b.status === 'pending').length;
  const confirmedBookings = bookings.filter(b => b.status === 'confirmed').length;
  const totalCustomers = customers.length;

  // Update stats
  document.getElementById('totalBookings').textContent = totalBookings;
  document.getElementById('pendingCount').textContent = pendingBookings;
  document.getElementById('confirmedCount').textContent = confirmedBookings;
  document.getElementById('totalCustomers').textContent = totalCustomers;

  // Load recent bookings
  adminState.recentData = bookings.sort((a, b) => b.createdAt - a.createdAt);
  adminState.recentPage = 1;
  renderRecentBookings(adminState.recentData);

  // Render mega calendar
  const calendarData = buildCalendarDataset(bookings, absences);
  renderMegaCalendar('adminCalendar', calendarData);

  updateStaffAlertPanel(absences);
}

// Render recent bookings with pagination/clickable details
function renderRecentBookings(bookings) {
  const container = document.getElementById('recentBookings');
  if (!container) return;

  if (bookings.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 3rem;">
        <div style="font-size: 4rem; margin-bottom: 1rem; opacity: 0.5;">📅</div>
        <p style="color: var(--gray-600);">No bookings yet</p>
      </div>
    `;
    const pagination = document.getElementById('recentPagination');
    if (pagination) pagination.innerHTML = '';
    return;
  }

  const totalPages = Math.ceil(bookings.length / adminState.recentPageSize) || 1;
  if (adminState.recentPage > totalPages) {
    adminState.recentPage = totalPages;
  }
  const start = (adminState.recentPage - 1) * adminState.recentPageSize;
  const currentSlice = bookings.slice(start, start + adminState.recentPageSize);

  container.innerHTML = currentSlice.map(booking => {
    const statusClass = booking.status === 'confirmed' 
      ? 'badge-confirmed' 
      : booking.status === 'cancelled' 
      ? 'badge-cancelled' 
      : 'badge-pending';
    
    const petEmoji = booking.petType === 'dog' ? '🐕' : '🐈';
    
    return `
      <div class="card recent-booking-card" data-booking-id="${booking.id}" style="margin-bottom: 1rem; cursor: pointer;">
        <div style="display: grid; grid-template-columns: auto 1fr auto; gap: 1.5rem; align-items: center;">
          <div style="font-size: 2.5rem;">${petEmoji}</div>
          <div>
            <h4 style="margin-bottom: 0.5rem; color: var(--gray-900);">${escapeHtml(booking.petName)}</h4>
            <p style="color: var(--gray-600); margin-bottom: 0.25rem; font-size: 0.875rem;">
              <strong>Customer:</strong> ${escapeHtml(booking.customerName)}
            </p>
            <p style="color: var(--gray-600); margin-bottom: 0.25rem; font-size: 0.875rem;">
              <strong>Package:</strong> ${escapeHtml(booking.packageName)}
            </p>
            <p style="color: var(--gray-500); font-size: 0.875rem;">
              📅 ${formatDate(booking.date)} at ${formatTime(booking.time)}
            </p>
          </div>
          <div>
            <span class="badge ${statusClass}">${escapeHtml(booking.status)}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.recent-booking-card').forEach(card => {
    card.addEventListener('click', () => {
      const bookingId = card.dataset.bookingId;
      openBookingDetail(bookingId);
    });
  });

  updateRecentPagination(bookings);
}

function updateRecentPagination(bookings) {
  const container = document.getElementById('recentPagination');
  if (!container) return;

  if (!bookings || bookings.length <= adminState.recentPageSize) {
    container.innerHTML = '';
    return;
  }

  const totalPages = Math.ceil(bookings.length / adminState.recentPageSize);
  const current = adminState.recentPage;
  let pagesHtml = '';

  const renderPageBtn = (page, label = page) => `
    <button ${page === current ? 'class="active"' : ''} data-page="${page}">${label}</button>
  `;

  pagesHtml += `<button data-nav="prev" ${current === 1 ? 'disabled' : ''}>‹</button>`;

  if (totalPages <= 5) {
    for (let i = 1; i <= totalPages; i++) {
      pagesHtml += renderPageBtn(i);
    }
  } else {
    const lastPage = totalPages;
    const displayPages = [1, 2, 3];
    displayPages.forEach(page => {
      if (page <= lastPage) {
        pagesHtml += renderPageBtn(page);
      }
    });
    pagesHtml += `<span style="color: var(--gray-400);">…</span>`;
    pagesHtml += renderPageBtn(lastPage);
  }

  pagesHtml += `<button data-nav="next" ${current === totalPages ? 'disabled' : ''}>Next</button>`;

  container.innerHTML = `<div class="pagination">${pagesHtml}</div>`;

  container.querySelectorAll('button[data-page]').forEach(btn => {
    btn.addEventListener('click', () => {
      adminState.recentPage = Number(btn.dataset.page);
      renderRecentBookings(adminState.recentData);
      updateRecentPagination(adminState.recentData);
    });
  });

  const prevBtn = container.querySelector('button[data-nav="prev"]');
  const nextBtn = container.querySelector('button[data-nav="next"]');

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (adminState.recentPage > 1) {
        adminState.recentPage -= 1;
        renderRecentBookings(adminState.recentData);
        updateRecentPagination(adminState.recentData);
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (adminState.recentPage < totalPages) {
        adminState.recentPage += 1;
        renderRecentBookings(adminState.recentData);
        updateRecentPagination(adminState.recentData);
      }
    });
  }
}

// Load pending bookings
function loadPendingBookings() {
  const bookings = getBookings();
  const pendingBookings = bookings.filter(b => b.status === 'pending');

  renderPendingBookingsTable(pendingBookings);

  // Setup search
  const searchInput = document.getElementById('pendingSearch');
  if (searchInput) {
    searchInput.addEventListener('input', function() {
      const query = this.value.toLowerCase();
      const filtered = pendingBookings.filter(booking => 
        booking.customerName.toLowerCase().includes(query) ||
        booking.petName.toLowerCase().includes(query) ||
        booking.packageName.toLowerCase().includes(query)
      );
      renderPendingBookingsTable(filtered);
    });
  }
}

// Render pending bookings table
function renderPendingBookingsTable(bookings) {
  const container = document.getElementById('pendingBookingsTable');
  if (!container) return;

  if (bookings.length === 0) {
    container.innerHTML = '<p class="empty-state">No pending bookings</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Customer</th>
            <th>Pet</th>
            <th>Package</th>
            <th>Date</th>
            <th>Time</th>
            <th>Phone</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${bookings.map(booking => `
            <tr>
              <td>${escapeHtml(booking.customerName)}</td>
              <td>${escapeHtml(booking.petName)} (${escapeHtml(booking.petType)})</td>
              <td>${escapeHtml(booking.packageName)}</td>
              <td>${formatDate(booking.date)}</td>
              <td>${formatTime(booking.time)}</td>
              <td>${escapeHtml(booking.phone)}</td>
              <td>
                <button class="btn btn-success btn-sm" onclick="confirmBooking('${booking.id}')">
                  Confirm
                </button>
                <button class="btn btn-outline btn-sm" onclick="openBookingDetail('${booking.id}')">
                  View
                </button>
                <button class="btn btn-danger btn-sm" onclick="cancelBooking('${booking.id}')">
                  Cancel
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// Load confirmed bookings
function loadConfirmedBookings() {
  const bookings = getBookings();
  const confirmedBookings = bookings.filter(b => b.status === 'confirmed');

  renderConfirmedBookingsTable(confirmedBookings);
}

// Render confirmed bookings table
function renderConfirmedBookingsTable(bookings) {
  const container = document.getElementById('confirmedBookingsTable');
  if (!container) return;

  if (bookings.length === 0) {
    container.innerHTML = '<p class="empty-state">No confirmed bookings</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Customer</th>
            <th>Pet</th>
            <th>Package</th>
            <th>Date</th>
            <th>Time</th>
            <th>Phone</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${bookings.map(booking => `
            <tr>
              <td>${escapeHtml(booking.customerName)}</td>
              <td>${escapeHtml(booking.petName)} (${escapeHtml(booking.petType)})</td>
              <td>${escapeHtml(booking.packageName)}</td>
              <td>${formatDate(booking.date)}</td>
              <td>${formatTime(booking.time)}</td>
              <td>${escapeHtml(booking.phone)}</td>
              <td>
                <button class="btn btn-danger btn-sm" onclick="cancelBooking('${booking.id}')">
                  Cancel
                </button>
                <button class="btn btn-outline btn-sm" onclick="openBookingDetail('${booking.id}')">
                  View
                </button>
                <button class="btn btn-secondary btn-sm" onclick="openRescheduleModal('${booking.id}')">
                  Reschedule
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// Load calendar view
function loadCalendarView() {
  const dateInput = document.getElementById('calendarDate');
  if (dateInput) {
    dateInput.min = getMinDate();
    dateInput.value = new Date().toISOString().split('T')[0];
    
    dateInput.addEventListener('change', function() {
      loadCalendarAppointments(this.value);
    });

    // Load today's appointments
    loadCalendarAppointments(dateInput.value);
  }
}

// Load appointments for selected date
function loadCalendarAppointments(date) {
  const bookings = getBookings();
  const dayBookings = bookings.filter(b => b.date === date && b.status !== 'cancelled');

  const container = document.getElementById('calendarAppointments');
  if (!container) return;

  if (dayBookings.length === 0) {
    container.innerHTML = '<p class="empty-state">No appointments for this date</p>';
    return;
  }

  // Sort by time
  dayBookings.sort((a, b) => {
    const timeA = a.time.replace('am', '').replace('pm', '');
    const timeB = b.time.replace('am', '').replace('pm', '');
    return timeA.localeCompare(timeB);
  });

  container.innerHTML = `
    <div class="grid">
      ${dayBookings.map(booking => {
        const statusClass = booking.status === 'confirmed' 
          ? 'badge-confirmed' 
          : 'badge-pending';
        
        return `
          <div class="card">
            <div class="card-body">
              <h3 class="card-title">${escapeHtml(booking.petName)}</h3>
              <p><strong>Customer:</strong> ${escapeHtml(booking.customerName)}</p>
              <p><strong>Package:</strong> ${escapeHtml(booking.packageName)}</p>
              <p><strong>Time:</strong> ${formatTime(booking.time)}</p>
              <p><strong>Phone:</strong> ${escapeHtml(booking.phone)}</p>
              <p><span class="badge ${statusClass}">${escapeHtml(booking.status)}</span></p>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// Load customer management
function loadCustomerManagement() {
  const users = getUsers();
  const customers = users.filter(u => u.role === 'customer');
  const bookings = getBookings();

  // Add booking count to each customer
  const customersWithBookings = customers.map(customer => {
    const customerBookings = bookings.filter(b => b.userId === customer.id);
    return {
      ...customer,
      bookingCount: customerBookings.length
    };
  });

  renderCustomerTable(customersWithBookings);
}

// Render customer table
function renderCustomerTable(customers) {
  const container = document.getElementById('customersTable');
  if (!container) return;

  if (customers.length === 0) {
    container.innerHTML = '<p class="empty-state">No customers yet</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Joined Date</th>
            <th>Total Bookings</th>
          </tr>
        </thead>
        <tbody>
          ${customers.map(customer => `
            <tr>
              <td>${escapeHtml(customer.name)}</td>
              <td>${escapeHtml(customer.email)}</td>
              <td>${formatDate(new Date(customer.createdAt).toISOString().split('T')[0])}</td>
              <td>${customer.bookingCount}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// Booking detail modal
function openBookingDetail(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const packages = getPackages();
  const pkg = packages.find(p => p.id === booking.packageId);
  const history = getBookingHistory()
    .filter(entry => entry.bookingId === bookingId)
    .sort((a, b) => b.timestamp - a.timestamp);

  const statusClass = booking.status === 'confirmed'
    ? 'badge-confirmed'
    : booking.status === 'cancelled'
    ? 'badge-cancelled'
    : 'badge-pending';

  const historyHtml = history.length
    ? `<div class="history-list">${history.map(item => `
        <div style="padding:0.5rem 0; border-bottom:1px dashed var(--gray-200);">
          <strong>${new Date(item.timestamp).toLocaleString()}</strong><br>
          <span style="color:var(--gray-600); text-transform:capitalize;">${escapeHtml(item.action)}</span> – ${escapeHtml(item.message || '')}
        </div>
      `).join('')}</div>`
    : '<p class="empty-state" style="padding:1rem;">No history yet.</p>';

  showModal(`
    <h3 style="margin-top:0;">${escapeHtml(booking.customerName)} · ${escapeHtml(booking.petName)}</h3>
    <p><strong>Service:</strong> ${escapeHtml(booking.packageName)}${pkg ? ` (${pkg.duration} min · $${pkg.price})` : ''}</p>
    <p><strong>Schedule:</strong> ${formatDate(booking.date)} at ${formatTime(booking.time)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(booking.phone)}</p>
    <p>
      <strong>Status:</strong>
      <span class="badge ${statusClass}">${escapeHtml(booking.status)}</span>
    </p>
    <h4>Activity</h4>
    ${historyHtml}
    <div class="modal-actions">
      ${booking.status === 'pending' ? `<button class="btn btn-success btn-sm" onclick="confirmBooking('${booking.id}')">Confirm</button>` : ''}
      ${booking.status !== 'cancelled' ? `<button class="btn btn-secondary btn-sm" onclick="openRescheduleModal('${booking.id}')">Reschedule</button>` : ''}
      ${booking.status !== 'cancelled' ? `<button class="btn btn-danger btn-sm" onclick="cancelBooking('${booking.id}')">Cancel</button>` : ''}
      <button class="btn btn-outline btn-sm" onclick="closeModal()">Close</button>
    </div>
  `);
}

function openRescheduleModal(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const packages = getPackages().filter(pkg => !booking.petType || pkg.type === booking.petType);

  const timeSlots = Array.isArray(STANDARD_TIME_SLOTS) ? STANDARD_TIME_SLOTS : ['9am','10am','11am','12pm','1pm','2pm','3pm','4pm','5pm'];
  const timeOptions = timeSlots.map(time => `
    <option value="${time}" ${booking.time === time ? 'selected' : ''}>${time}</option>
  `).join('');

  const packageOptions = packages.map(pkg => `
    <option value="${pkg.id}" ${booking.packageId === pkg.id ? 'selected' : ''}>
      ${pkg.name} • $${pkg.price}
    </option>
  `).join('');

  showModal(`
    <h3>Reschedule ${escapeHtml(booking.petName)}</h3>
    <form id="rescheduleForm" onsubmit="handleRescheduleSubmit(event, '${booking.id}')">
      <div class="form-group">
        <label class="form-label" for="rescheduleDate">New Date</label>
        <input type="date" id="rescheduleDate" class="calendar-input" value="${booking.date}" min="${getMinDate()}" required>
      </div>
      <div class="form-group">
        <label class="form-label" for="rescheduleTime">Time Slot</label>
        <select id="rescheduleTime" class="form-select" required>${timeOptions}</select>
      </div>
      <div class="form-group">
        <label class="form-label" for="reschedulePackage">Service</label>
        <select id="reschedulePackage" class="form-select" required>${packageOptions}</select>
      </div>
      <div class="form-group">
        <label class="form-label" for="rescheduleNote">Note to customer</label>
        <textarea id="rescheduleNote" class="form-input" rows="3" placeholder="Optional instructions or reason"></textarea>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" type="submit">Save Changes</button>
        <button class="btn btn-outline" type="button" onclick="closeModal()">Cancel</button>
      </div>
    </form>
  `);
}

function handleRescheduleSubmit(event, bookingId) {
  event.preventDefault();
  const dateInput = document.getElementById('rescheduleDate');
  const timeInput = document.getElementById('rescheduleTime');
  const packageInput = document.getElementById('reschedulePackage');
  const noteInput = document.getElementById('rescheduleNote');

  const newDate = dateInput?.value;
  const newTime = timeInput?.value;
  const newPackageId = packageInput?.value;
  if (!newDate || !newTime || !newPackageId) {
    alert('Please complete all fields.');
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
    action: 'rescheduled',
    message: `Moved to ${formatDate(newDate)} at ${formatTime(newTime)}. ${selectedPackage ? selectedPackage.name : ''}`,
    actor: 'admin',
    note: noteInput?.value?.trim() || ''
  });

  closeModal();
  switchView(currentView);
  alert('Booking rescheduled and set to pending for confirmation.');
}

// Staff absences
function loadStaffAbsencesView() {
  const absences = getStaffAbsences().sort((a, b) => b.createdAt - a.createdAt);
  renderStaffAbsenceTable(absences);
}

function renderStaffAbsenceTable(absences) {
  const container = document.getElementById('staffAbsenceTable');
  if (!container) return;

  if (!absences.length) {
    container.innerHTML = '<p class="empty-state">No staff absence requests yet.</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Staff</th>
            <th>Date</th>
            <th>Reason</th>
            <th>Status</th>
            <th>Proof</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${absences.map(absence => {
            const badgeClass = absence.status === 'approved'
              ? 'badge-confirmed'
              : absence.status === 'pending'
              ? 'badge-pending'
              : 'badge-cancelled';
            return `
              <tr>
                <td>${escapeHtml(absence.staffName)}</td>
                <td>${formatDate(absence.date)}</td>
                <td>${escapeHtml(absence.reason)}</td>
                <td><span class="badge ${badgeClass}">${escapeHtml(absence.status)}</span></td>
                <td>${absence.proofData ? `<button class="btn btn-outline btn-sm" onclick="previewAbsenceProof('${absence.id}')">View</button>` : '—'}</td>
                <td>
                  <button class="btn btn-secondary btn-sm" onclick="openAbsenceDetail('${absence.id}')">Review</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function previewAbsenceProof(absenceId) {
  const absence = getStaffAbsences().find(a => a.id === absenceId);
  if (!absence || !absence.proofData) return;

  showModal(`
    <h3>Proof from ${escapeHtml(absence.staffName)}</h3>
    ${absence.proofData.includes('pdf')
      ? `<iframe src="${absence.proofData}" style="width:100%;height:400px;"></iframe>`
      : `<img src="${absence.proofData}" alt="Proof" style="width:100%;border-radius:var(--radius);">`}
    <div class="modal-actions">
      <button class="btn btn-outline" onclick="closeModal()">Close</button>
    </div>
  `);
}

function openAbsenceDetail(absenceId) {
  const absence = getStaffAbsences().find(a => a.id === absenceId);
  if (!absence) return;

  const canReview = absence.status === 'pending';
  showModal(`
    <h3>Review ${escapeHtml(absence.staffName)}</h3>
    <p><strong>Date:</strong> ${formatDate(absence.date)}</p>
    <p><strong>Reason:</strong> ${escapeHtml(absence.reason)}</p>
    ${absence.proofData ? `<div style="margin:1rem 0;">
      ${absence.proofData.includes('pdf')
        ? `<iframe src="${absence.proofData}" style="width:100%;height:320px;"></iframe>`
        : `<img src="${absence.proofData}" style="width:100%;border-radius:var(--radius);">`}
    </div>` : '<p>No proof submitted.</p>'}
    <div class="form-group">
      <label class="form-label" for="absenceNote">Admin Note</label>
      <textarea id="absenceNote" class="form-input" rows="3" placeholder="Add a note for the staff">${absence.adminNote || ''}</textarea>
    </div>
    <div class="modal-actions">
      ${canReview ? `
        <button class="btn btn-success btn-sm" onclick="processAbsence('${absence.id}', 'approved')">Approve</button>
        <button class="btn btn-danger btn-sm" onclick="processAbsence('${absence.id}', 'rejected')">Reject</button>
      ` : ''}
      <button class="btn btn-outline btn-sm" onclick="closeModal()">Close</button>
    </div>
  `);
}

function processAbsence(absenceId, status) {
  const absences = getStaffAbsences();
  const absence = absences.find(a => a.id === absenceId);
  if (!absence) return;

  const noteInput = document.getElementById('absenceNote');
  absence.status = status;
  absence.adminNote = noteInput ? noteInput.value.trim() : '';
  absence.reviewedAt = Date.now();

  saveStaffAbsences(absences);
  closeModal();
  loadStaffAbsencesView();
  updateStaffAlertPanel(absences);
  alert(`Marked as ${status}.`);
}

function updateStaffAlertPanel(absences = getStaffAbsences()) {
  const container = document.getElementById('staffAlertPanel');
  if (!container) return;

  const pending = absences.filter(a => a.status === 'pending');
  if (pending.length === 0) {
    container.innerHTML = '<p class="empty-state" style="margin:0;">All caught up!</p>';
    return;
  }

  container.innerHTML = pending.slice(0, 3).map(absence => `
    <div class="sidebar-panel-item">
      <strong>${escapeHtml(absence.staffName)}</strong>
      <p style="margin:0.25rem 0;">${formatDate(absence.date)}</p>
      <button class="btn btn-outline btn-sm" data-absence-id="${absence.id}">Review</button>
    </div>
  `).join('') + (pending.length > 3 ? `<p style="font-size:0.875rem;color:var(--gray-500);">+${pending.length - 3} more</p>` : '');

  container.querySelectorAll('[data-absence-id]').forEach(btn => {
    btn.addEventListener('click', () => openAbsenceDetail(btn.dataset.absenceId));
  });
}

// Booking history log view
function renderBookingHistory() {
  const container = document.getElementById('bookingHistoryTable');
  if (!container) return;

  const history = getBookingHistory().sort((a, b) => b.timestamp - a.timestamp);
  if (!history.length) {
    container.innerHTML = '<p class="empty-state">No booking activity yet.</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Booking ID</th>
            <th>Action</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          ${history.map(entry => `
            <tr>
              <td>${new Date(entry.timestamp).toLocaleString()}</td>
              <td>${escapeHtml(entry.bookingId)}</td>
              <td>${escapeHtml(entry.action)}${entry.actor ? ` (${escapeHtml(entry.actor)})` : ''}</td>
              <td>${escapeHtml(entry.message || entry.note || '')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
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

// Confirm booking
function confirmBooking(bookingId) {
  if (!confirm('Are you sure you want to confirm this booking?')) {
    return;
  }

  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  
  if (booking) {
    booking.status = 'confirmed';
    saveBookings(bookings);
    logBookingHistory({
      bookingId,
      action: 'confirmed',
      message: `Confirmed for ${formatDate(booking.date)} at ${formatTime(booking.time)}`,
      actor: 'admin'
    });
    closeModal();
    
    // Reload current view
    switchView(currentView);
    alert('Booking confirmed successfully!');
  }
}

// Cancel booking
function cancelBooking(bookingId, note = '') {
  if (!confirm('Are you sure you want to cancel this booking?')) {
    return;
  }

  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  
  if (booking) {
    booking.status = 'cancelled';
    saveBookings(bookings);
    logBookingHistory({
      bookingId,
      action: 'cancelled',
      message: note || 'Booking cancelled by admin',
      actor: 'admin'
    });
    closeModal();
    
    // Reload current view
    switchView(currentView);
    alert('Booking cancelled successfully!');
  }
}

// Make functions globally available
window.confirmBooking = confirmBooking;
window.cancelBooking = cancelBooking;
window.openBookingDetail = openBookingDetail;
window.openRescheduleModal = openRescheduleModal;
window.handleRescheduleSubmit = handleRescheduleSubmit;
window.previewAbsenceProof = previewAbsenceProof;
window.openAbsenceDetail = openAbsenceDetail;
window.processAbsence = processAbsence;
window.closeModal = closeModal;

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  if (document.getElementById('adminDashboard')) {
    initAdminDashboard();
  }
});


/* ============================================
   BestBuddies Pet Grooming - Main Utilities
   ============================================ */

const STANDARD_TIME_SLOTS = ['9am','10am','11am','12pm','1pm','2pm','3pm','4pm','5pm'];
window.STANDARD_TIME_SLOTS = STANDARD_TIME_SLOTS;

// Initialize default data on first load
function initializeData() {
  // Initialize users array
  if (!localStorage.getItem('users')) {
    localStorage.setItem('users', JSON.stringify([]));
  }

  // Initialize bookings array
  if (!localStorage.getItem('bookings')) {
    localStorage.setItem('bookings', JSON.stringify([]));
  }

  // Initialize packages array with default packages
  if (!localStorage.getItem('packages')) {
    const defaultPackages = [
      // Dog packages
      { id: 'dog-basic', name: 'Basic Grooming', type: 'dog', price: 45, duration: 60 },
      { id: 'dog-full', name: 'Full Grooming', type: 'dog', price: 75, duration: 90 },
      { id: 'dog-bath', name: 'Bath & Brush', type: 'dog', price: 35, duration: 45 },
      // Cat packages
      { id: 'cat-basic', name: 'Basic Grooming', type: 'cat', price: 50, duration: 60 },
      { id: 'cat-full', name: 'Full Grooming', type: 'cat', price: 80, duration: 90 },
      { id: 'cat-bath', name: 'Bath Only', type: 'cat', price: 40, duration: 45 }
    ];
    localStorage.setItem('packages', JSON.stringify(defaultPackages));
  }

  // Create default admin if not exists
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const adminExists = users.some(user => user.email === 'admin@gmail.com');
  
  if (!adminExists) {
    const defaultAdmin = {
      id: 'admin-001',
      name: 'Admin User',
      email: 'admin@gmail.com',
      password: 'admin12345',
      role: 'admin',
      createdAt: Date.now()
    };
    users.push(defaultAdmin);
    localStorage.setItem('users', JSON.stringify(users));
  }

  // Initialize staff absences array
  if (!localStorage.getItem('staffAbsences')) {
    localStorage.setItem('staffAbsences', JSON.stringify([]));
  }

  // Initialize booking history log
  if (!localStorage.getItem('bookingHistory')) {
    localStorage.setItem('bookingHistory', JSON.stringify([]));
  }
}

// Get current user from localStorage
function getCurrentUser() {
  const userStr = localStorage.getItem('currentUser');
  return userStr ? JSON.parse(userStr) : null;
}

// Set current user in localStorage
function setCurrentUser(user) {
  localStorage.setItem('currentUser', JSON.stringify(user));
}

// Clear current user
function clearCurrentUser() {
  localStorage.removeItem('currentUser');
}

// Get all users
function getUsers() {
  return JSON.parse(localStorage.getItem('users') || '[]');
}

// Get all bookings
function getBookings() {
  return JSON.parse(localStorage.getItem('bookings') || '[]');
}

// Save bookings
function saveBookings(bookings) {
  localStorage.setItem('bookings', JSON.stringify(bookings));
}

// Get packages
function getPackages() {
  return JSON.parse(localStorage.getItem('packages') || '[]');
}

// Staff absences helpers
function getStaffAbsences() {
  return JSON.parse(localStorage.getItem('staffAbsences') || '[]');
}

function saveStaffAbsences(absences) {
  localStorage.setItem('staffAbsences', JSON.stringify(absences));
}

// Booking history helpers
function getBookingHistory() {
  return JSON.parse(localStorage.getItem('bookingHistory') || '[]');
}

function saveBookingHistory(history) {
  localStorage.setItem('bookingHistory', JSON.stringify(history));
}

function logBookingHistory(entry) {
  const history = getBookingHistory();
  history.push({
    id: 'hist-' + Date.now(),
    timestamp: Date.now(),
    ...entry
  });
  saveBookingHistory(history);
}

// Simple routing helper
function redirect(path) {
  window.location.href = path;
}

// Format date for display
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
}

// Format time for display
function formatTime(timeString) {
  return timeString;
}

// Generate unique ID
function generateId() {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
  return `${dateStr}_${timeStr}`;
}

// Check if date is in the past
function isPastDate(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(dateString);
  date.setHours(0, 0, 0, 0);
  return date < today;
}

// Get minimum date (today)
function getMinDate() {
  const today = new Date();
  return today.toISOString().split('T')[0];
}

// Mega calendar renderer shared across dashboards
function renderMegaCalendar(containerId, dataset = {}) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const state = container.__calendarState || { monthOffset: 0 };
  container.__calendarState = state;
  state.dataset = dataset;

  const baseDate = new Date();
  const displayDate = new Date(baseDate.getFullYear(), baseDate.getMonth() + state.monthOffset, 1);
  const monthName = displayDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const firstDayOfMonth = new Date(displayDate.getFullYear(), displayDate.getMonth(), 1);
  const lastDayOfMonth = new Date(displayDate.getFullYear(), displayDate.getMonth() + 1, 0);
  const startWeekday = firstDayOfMonth.getDay(); // 0-6

  const days = [];
  for (let i = 0; i < startWeekday; i++) {
    days.push(null);
  }
  for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
    const date = new Date(displayDate.getFullYear(), displayDate.getMonth(), day);
    const iso = date.toISOString().split('T')[0];
    days.push({
      day,
      iso,
      stats: dataset[iso] || { bookings: 0, absences: 0 }
    });
  }

  while (days.length % 7 !== 0) {
    days.push(null);
  }

  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  container.innerHTML = `
    <div class="mega-calendar">
      <div class="calendar-header">
        <button class="calendar-nav" data-cal-action="prev">←</button>
        <h3>${monthName}</h3>
        <button class="calendar-nav" data-cal-action="next">→</button>
      </div>
      <div class="calendar-grid calendar-grid-head">
        ${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => `<div class="calendar-cell head">${d}</div>`).join('')}
      </div>
      <div class="calendar-grid calendar-grid-body">
        ${weeks.map(week => week.map(day => {
          if (!day) {
            return '<div class="calendar-cell empty"></div>';
          }
          const { bookings = 0, absences = 0 } = day.stats || {};
          const hasEvents = bookings > 0 || absences > 0;
          return `
            <div class="calendar-cell day ${hasEvents ? 'has-events' : ''}">
              <span class="day-number">${day.day}</span>
              ${hasEvents ? `
                <div class="event-dots">
                  ${bookings ? `<span class="event-dot bookings">${bookings}</span>` : ''}
                  ${absences ? `<span class="event-dot absences">${absences}</span>` : ''}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')).join('')}
      </div>
      <div class="calendar-legend">
        <div><span class="event-dot bookings"></span> Bookings</div>
        <div><span class="event-dot absences"></span> Staff Absences</div>
      </div>
    </div>
  `;

  const prevBtn = container.querySelector('[data-cal-action="prev"]');
  const nextBtn = container.querySelector('[data-cal-action="next"]');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      state.monthOffset -= 1;
      renderMegaCalendar(containerId, state.dataset);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      state.monthOffset += 1;
      renderMegaCalendar(containerId, state.dataset);
    });
  }
}

function buildCalendarDataset(bookings = [], absences = []) {
  const dataset = {};
  bookings
    .filter(b => b.status !== 'cancelled')
    .forEach(booking => {
      if (!dataset[booking.date]) {
        dataset[booking.date] = { bookings: 0, absences: 0 };
      }
      dataset[booking.date].bookings += 1;
    });

  absences
    .filter(absence => !['rejected', 'cancelledByStaff'].includes(absence.status))
    .forEach(absence => {
    if (!dataset[absence.date]) {
      dataset[absence.date] = { bookings: 0, absences: 0 };
    }
    dataset[absence.date].absences += 1;
    });

  return dataset;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  initializeData();
});


/* =================================================================
   profile.js — My Profile Page
   CineVerse | Person 4: Payments & User Accounts
   Renders user profile, Edit Profile modal, data-driven Watchlist
   (add/remove/clear), data-driven Booking History, and Logout.
   ================================================================= */

(function () {
  'use strict';

  const CURRENT_USER_KEY = 'cineverse_current_user';
  const USERS_KEY = 'cineverse_users';
  const BOOKINGS_KEY = 'cineverse_bookings';
  const WATCHLIST_KEY = 'cineverse_watchlist';

  /* ---- Default Demo Data (for first-time visit) ---- */
  const DEFAULT_USER = {
    name: 'Ayesha Khan',
    handle: 'ayesha.k',
    email: 'ayesha@cineverse.example',
    memberSince: 'Nov 2026',
    tier: 'CineVerse Gold'
  };

  const SAMPLE_WATCHLIST = [
    {
      id: 'dune-part-three',
      title: 'Dune: Part Three',
      genre: 'Sci-Fi • 2026',
      poster: '../assets/posters/dune-part-three.jpg'
    },
    {
      id: 'project-hail-mary',
      title: 'Project Hail Mary',
      genre: 'Sci-Fi • 2026',
      poster: '../assets/posters/project-hail-mary.jpg'
    },
    {
      id: 'avengers-doomsday',
      title: 'Avengers: Doomsday',
      genre: 'Action • 2026',
      poster: '../assets/posters/avengers-doomsday.jpg'
    }
  ];

  /* ---- Storage Helpers ---- */
  function getCurrentUser() {
    try {
      const saved = JSON.parse(localStorage.getItem(CURRENT_USER_KEY));
      if (saved && saved.name) return saved;
    } catch {
      /* fall through */
    }
    return null;
  }

  function getWatchlist() {
    try {
      const raw = localStorage.getItem(WATCHLIST_KEY);
      if (raw !== null) return JSON.parse(raw);
    } catch {
      /* fall through */
    }
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(SAMPLE_WATCHLIST));
    return [...SAMPLE_WATCHLIST];
  }

  function saveWatchlist(list) {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list));
  }

  function getBookings() {
    try {
      const raw = JSON.parse(localStorage.getItem(BOOKINGS_KEY));
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  /* ---- Toast Notification ---- */
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('profile-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2600);
  }

  /* ---- Render User Header & Info Tab ---- */
  function renderUserProfile() {
    let user = getCurrentUser();
    const isGuest = !user;
    if (!user) {
      user = DEFAULT_USER;
    }

    const initials = user.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) { return part[0].toUpperCase(); })
      .join('');

    document.getElementById('profile-avatar').textContent = initials || 'CV';
    document.getElementById('profile-name').textContent = user.name + (isGuest ? ' (Demo)' : '');
    document.getElementById('profile-email').textContent = '@' + (user.handle || 'member') + ' • ' + user.email;

    document.getElementById('info-name').textContent = user.name;
    document.getElementById('info-handle').textContent = '@' + (user.handle || 'member');
    document.getElementById('info-email').textContent = user.email;
    document.getElementById('info-since').textContent = user.memberSince || 'Nov 2026';
    document.getElementById('info-tier').textContent = user.tier || 'CineVerse Member';

    const watchlist = getWatchlist();
    const bookings = getBookings();
    document.getElementById('stat-watchlist').textContent = watchlist.length;
    document.getElementById('stat-bookings').textContent = bookings.length;
    document.getElementById('tab-count-watchlist').textContent = watchlist.length;
    document.getElementById('tab-count-bookings').textContent = bookings.length;
  }

  /* ---- Render Watchlist ---- */
  function renderWatchlist() {
    const grid = document.getElementById('watchlist-grid');
    const empty = document.getElementById('watchlist-empty');
    const clearBtn = document.getElementById('btn-clear-watchlist');
    const list = getWatchlist();

    document.getElementById('stat-watchlist').textContent = list.length;
    document.getElementById('tab-count-watchlist').textContent = list.length;

    if (list.length === 0) {
      grid.innerHTML = '';
      grid.style.display = 'none';
      empty.style.display = 'block';
      if (clearBtn) clearBtn.style.display = 'none';
      return;
    }

    grid.style.display = 'grid';
    empty.style.display = 'none';
    if (clearBtn) clearBtn.style.display = 'inline-flex';

    grid.innerHTML = '';
    list.forEach(function (movie) {
      const card = document.createElement('article');
      card.className = 'watchlist-card';
      card.innerHTML =
        '<div class="watchlist-poster">' +
          '<img src="' + movie.poster + '" alt="' + movie.title + ' poster" onerror="this.src=\'../images/movie-poster.svg\'">' +
        '</div>' +
        '<div class="watchlist-info">' +
          '<h4>' + movie.title + '</h4>' +
          '<p>' + movie.genre + '</p>' +
          '<div class="watchlist-actions">' +
            '<a class="btn btn--primary btn--sm" href="select-cinema.html">Book</a>' +
            '<button class="btn btn--ghost btn--sm" type="button" data-remove-id="' + movie.id + '">Remove</button>' +
          '</div>' +
        '</div>';
      grid.appendChild(card);
    });

    grid.querySelectorAll('[data-remove-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.dataset.removeId;
        const updated = getWatchlist().filter(function (m) { return m.id !== id; });
        saveWatchlist(updated);
        renderWatchlist();
        showToast('Removed from your Watchlist.');
      });
    });
  }

  /* ---- Watchlist Add & Clear Controls ---- */
  function initWatchlistControls() {
    const clearBtn = document.getElementById('btn-clear-watchlist');
    const addSampleBtn = document.getElementById('btn-add-sample-watchlist');

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        saveWatchlist([]);
        renderWatchlist();
        showToast('Watchlist cleared.');
      });
    }

    if (addSampleBtn) {
      addSampleBtn.addEventListener('click', function () {
        const current = getWatchlist();
        const extra = {
          id: 'wicked-for-good-' + Date.now(),
          title: 'Wicked: For Good',
          genre: 'Musical • 2026',
          poster: '../assets/posters/wicked-for-good.jpg'
        };
        current.unshift(extra);
        saveWatchlist(current);
        renderWatchlist();
        showToast('Added "Wicked: For Good" to Watchlist.');
      });
    }
  }

  /* ---- Render Booking History ---- */
  function renderBookingHistory() {
    const listEl = document.getElementById('bookings-list');
    const emptyEl = document.getElementById('bookings-empty');
    const bookings = getBookings();

    document.getElementById('stat-bookings').textContent = bookings.length;
    document.getElementById('tab-count-bookings').textContent = bookings.length;

    if (bookings.length === 0) {
      listEl.innerHTML = '';
      listEl.style.display = 'none';
      emptyEl.style.display = 'block';
      return;
    }

    listEl.style.display = 'flex';
    emptyEl.style.display = 'none';
    listEl.innerHTML = '';

    bookings.forEach(function (b) {
      const item = document.createElement('article');
      item.className = 'booking-history-item';
      const seatsText = Array.isArray(b.seats) ? b.seats.join(', ') : (b.seats || 'N/A');
      item.innerHTML =
        '<div class="booking-history-poster">' +
          '<img src="' + (b.poster || '../images/movie-poster.svg') + '" alt="' + b.movieTitle + ' poster" onerror="this.src=\'../images/movie-poster.svg\'">' +
        '</div>' +
        '<div class="booking-history-info">' +
          '<div class="booking-history-header">' +
            '<h4>' + b.movieTitle + '</h4>' +
            '<span class="booking-status booking-status--confirmed">' + (b.status || 'Confirmed') + '</span>' +
          '</div>' +
          '<ul class="booking-history-meta">' +
            '<li>Cinema: ' + b.cinema + '</li>' +
            '<li>Showtime: ' + b.date + ' • ' + b.time + '</li>' +
            '<li>Seats: ' + seatsText + ' (' + (b.paymentMethod || 'Card') + ')</li>' +
          '</ul>' +
          '<div class="booking-history-footer">' +
            '<span class="booking-ref">Ref: <strong>' + b.ref + '</strong></span>' +
            '<span class="booking-total">Rs. ' + Number(b.total).toLocaleString('en-PK') + '</span>' +
          '</div>' +
        '</div>';
      listEl.appendChild(item);
    });
  }

  /* ---- Section Tabs ---- */
  function initSectionTabs() {
    const btns = document.querySelectorAll('.section-tab-btn');
    const sections = document.querySelectorAll('[data-section]');

    function activateTab(tabName) {
      btns.forEach(function (b) {
        const active = b.dataset.tab === tabName;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      sections.forEach(function (sec) {
        sec.classList.toggle('is-active', sec.dataset.section === tabName);
      });
    }

    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activateTab(btn.dataset.tab);
      });
    });

    const params = new URLSearchParams(window.location.search);
    const initialTab = params.get('tab');
    if (initialTab === 'bookings' || initialTab === 'watchlist') {
      activateTab(initialTab);
    }
  }

  /* ---- Edit Profile Modal ---- */
  function initEditModal() {
    const openBtn = document.getElementById('btn-edit-profile');
    const modal = document.getElementById('edit-modal');
    const closeBtn = document.getElementById('close-edit-modal');
    const cancelBtn = document.getElementById('cancel-edit-modal');
    const form = document.getElementById('edit-profile-form');

    if (!openBtn || !modal || !form) return;

    function openModal() {
      const user = getCurrentUser() || DEFAULT_USER;
      document.getElementById('edit-name').value = user.name;
      document.getElementById('edit-handle').value = user.handle || '';
      document.getElementById('edit-email').value = user.email;
      document.getElementById('edit-alert').style.display = 'none';
      modal.classList.add('is-open');
      document.getElementById('edit-name').focus();
    }

    function closeModal() {
      modal.classList.remove('is-open');
    }

    openBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = document.getElementById('edit-name').value.trim();
      const handle = document.getElementById('edit-handle').value.trim().replace(/^@/, '');
      const email = document.getElementById('edit-email').value.trim().toLowerCase();
      const alertEl = document.getElementById('edit-alert');

      if (name.length < 2) {
        alertEl.className = 'form-alert form-alert--error';
        alertEl.textContent = 'Name must be at least 2 characters.';
        alertEl.style.display = 'block';
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alertEl.className = 'form-alert form-alert--error';
        alertEl.textContent = 'Please enter a valid email address.';
        alertEl.style.display = 'block';
        return;
      }

      const current = getCurrentUser() || DEFAULT_USER;
      const updated = {
        ...current,
        name: name,
        handle: handle || current.handle,
        email: email
      };

      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updated));

      try {
        const users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
        const idx = users.findIndex(function (u) { return u.email.toLowerCase() === current.email.toLowerCase(); });
        if (idx !== -1) {
          users[idx] = { ...users[idx], name: updated.name, handle: updated.handle, email: updated.email };
          localStorage.setItem(USERS_KEY, JSON.stringify(users));
        }
      } catch {
        /* ignore */
      }

      renderUserProfile();
      closeModal();
      showToast('Profile updated successfully.');
    });
  }

  /* ---- Logout / Switch User ---- */
  function initLogout() {
    const logoutBtn = document.getElementById('btn-logout');
    if (!logoutBtn) return;

    logoutBtn.addEventListener('click', function () {
      localStorage.removeItem(CURRENT_USER_KEY);
      showToast('Signed out. Redirecting to login...');
      setTimeout(function () {
        window.location.href = 'login.html';
      }, 700);
    });
  }

  /* ---- Mobile Menu ---- */
  function initMobileMenu() {
    const toggle = document.getElementById('nav-toggle');
    const menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;
    toggle.addEventListener('click', function () {
      const isOpen = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initMobileMenu();
    renderUserProfile();
    renderWatchlist();
    renderBookingHistory();
    initSectionTabs();
    initWatchlistControls();
    initEditModal();
    initLogout();
  });
})();

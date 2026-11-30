/* =================================================================
   checkout.js — Checkout & Payment Page (4-State Flow)
   CineVerse | Person 4: Payments & User Accounts
   States:
     1) Summary & Payment Form (#panel-checkout)
     2) Processing (#panel-processing)
     3) Error (#panel-error)
     4) Order Confirmed + QR Ticket (#panel-confirmed)
   ================================================================= */

(function () {
  'use strict';

  /* ---- LocalStorage Keys (aligned with js/booking.js) ---- */
  const BOOKING_STATE_KEY = 'cineverse_booking_state';
  const BOOKINGS_KEY = 'cineverse_bookings';
  const CURRENT_USER_KEY = 'cineverse_current_user';

  /* ---- Pricing Constants ---- */
  const TICKET_UNIT_PRICE = 600; // Rs. 600 per seat (matches booking.js)
  const SERVICE_FEE_RATE = 0.05; // 5% booking & service fee
  const MEMBER_DISCOUNT_RATE = 0.10; // 10% off for logged-in members

  /* ---- Fallback Sample Booking (used if user opens checkout directly) ---- */
  const SAMPLE_BOOKING = {
    movieId: 'dune-part-three',
    movieTitle: 'Dune: Part Three',
    poster: '../assets/posters/dune-part-three.jpg',
    cinema: 'Centaurus Cineplex, Islamabad',
    date: 'Sat, 30 Nov 2026',
    time: '07:30 PM',
    seats: ['D4', 'D5'],
    pricePerSeat: TICKET_UNIT_PRICE
  };

  let activeMethod = 'card';
  let currentBooking = null;

  /* ---- Helpers ---- */
  function formatCurrency(amount) {
    return 'Rs. ' + Number(amount).toLocaleString('en-PK');
  }

  function getSavedUser() {
    try {
      return JSON.parse(localStorage.getItem(CURRENT_USER_KEY)) || null;
    } catch {
      return null;
    }
  }

  function loadBookingData() {
    try {
      const raw = localStorage.getItem(BOOKING_STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.seats && parsed.seats.length > 0) {
          return {
            movieId: parsed.movieId || SAMPLE_BOOKING.movieId,
            movieTitle: parsed.movieTitle || parsed.movie || SAMPLE_BOOKING.movieTitle,
            poster: parsed.poster || SAMPLE_BOOKING.poster,
            cinema: parsed.cinema || localStorage.getItem('cineverse_selected_cinema') || SAMPLE_BOOKING.cinema,
            date: parsed.date || localStorage.getItem('cineverse_selected_date') || SAMPLE_BOOKING.date,
            time: parsed.time || localStorage.getItem('cineverse_selected_time') || SAMPLE_BOOKING.time,
            seats: parsed.seats,
            pricePerSeat: parsed.pricePerSeat || TICKET_UNIT_PRICE
          };
        }
      }
    } catch {
      /* Fall back to sample booking below */
    }
    return { ...SAMPLE_BOOKING };
  }

  function calculateTotals(booking) {
    const seatCount = booking.seats.length;
    const subtotal = seatCount * booking.pricePerSeat;
    const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE);
    const user = getSavedUser();
    const discount = user ? Math.round(subtotal * MEMBER_DISCOUNT_RATE) : 0;
    const total = subtotal + serviceFee - discount;
    return { seatCount, subtotal, serviceFee, discount, total, isMember: Boolean(user) };
  }

  /* ---- Render Booking Summary ---- */
  function renderSummary() {
    currentBooking = loadBookingData();
    const totals = calculateTotals(currentBooking);
    currentBooking.totals = totals;

    const posterEl = document.getElementById('summary-poster');
    if (posterEl) {
      posterEl.src = currentBooking.poster;
      posterEl.alt = currentBooking.movieTitle + ' poster';
      posterEl.onerror = function () {
        this.src = '../images/movie-poster.svg';
      };
    }

    document.getElementById('summary-title').textContent = currentBooking.movieTitle;
    document.getElementById('summary-cinema').textContent = currentBooking.cinema;
    document.getElementById('summary-datetime').textContent = currentBooking.date + ' • ' + currentBooking.time;

    const seatsContainer = document.getElementById('summary-seats');
    seatsContainer.innerHTML = '';
    currentBooking.seats.forEach(function (seat) {
      const span = document.createElement('span');
      span.className = 'seat-tag';
      span.textContent = seat;
      seatsContainer.appendChild(span);
    });

    document.getElementById('summary-ticket-count').textContent =
      totals.seatCount + (totals.seatCount === 1 ? ' Ticket' : ' Tickets') + ' × ' + formatCurrency(currentBooking.pricePerSeat);
    document.getElementById('summary-subtotal').textContent = formatCurrency(totals.subtotal);
    document.getElementById('summary-fee').textContent = formatCurrency(totals.serviceFee);

    const discountRow = document.getElementById('summary-discount-row');
    if (totals.isMember && totals.discount > 0) {
      discountRow.style.display = 'flex';
      document.getElementById('summary-discount').textContent = '− ' + formatCurrency(totals.discount);
    } else {
      discountRow.style.display = 'none';
    }

    document.getElementById('summary-total').textContent = formatCurrency(totals.total);
    document.getElementById('pay-btn-amount').textContent = formatCurrency(totals.total);
  }

  /* ---- State Switching (1: checkout, 2: processing, 3: error, 4: confirmed) ---- */
  function showState(panelId) {
    const panels = ['panel-checkout', 'panel-processing', 'panel-error', 'panel-confirmed'];
    panels.forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.toggle('is-active', id === panelId);
      }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---- Payment Method Tabs ---- */
  function initPaymentTabs() {
    const tabs = document.querySelectorAll('.payment-tab');
    const fieldPanels = document.querySelectorAll('.payment-fields');

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        activeMethod = tab.dataset.method;

        tabs.forEach(function (t) {
          const isSelected = t === tab;
          t.classList.toggle('is-active', isSelected);
          t.setAttribute('aria-selected', String(isSelected));
        });

        fieldPanels.forEach(function (panel) {
          panel.classList.toggle('is-active', panel.id === 'fields-' + activeMethod);
        });

        clearAllFieldErrors();
      });
    });
  }

  /* ---- Input Formatting ---- */
  function initInputFormatting() {
    const cardNumber = document.getElementById('card-number');
    const cardExpiry = document.getElementById('card-expiry');
    const cardCvv = document.getElementById('card-cvv');

    if (cardNumber) {
      cardNumber.addEventListener('input', function (e) {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
        e.target.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
      });
    }

    if (cardExpiry) {
      cardExpiry.addEventListener('input', function (e) {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
        if (digits.length >= 3) {
          e.target.value = digits.slice(0, 2) + '/' + digits.slice(2);
        } else {
          e.target.value = digits;
        }
      });
    }

    if (cardCvv) {
      cardCvv.addEventListener('input', function (e) {
        e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
      });
    }

    ['jc-phone', 'ep-phone'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', function (e) {
          e.target.value = e.target.value.replace(/\D/g, '').slice(0, 11);
        });
      }
    });

    ['jc-mpin', 'ep-mpin'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', function (e) {
          e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
        });
      }
    });
  }

  /* ---- Validation ---- */
  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(errorId);
    if (input) input.classList.add('has-error');
    if (err) {
      err.textContent = message;
      err.classList.add('is-visible');
    }
  }

  function clearAllFieldErrors() {
    document.querySelectorAll('.has-error').forEach(function (el) {
      el.classList.remove('has-error');
    });
    document.querySelectorAll('.field-error').forEach(function (el) {
      el.classList.remove('is-visible');
    });
  }

  function validatePaymentFields() {
    clearAllFieldErrors();
    const errors = [];

    if (activeMethod === 'card') {
      const name = document.getElementById('card-name').value.trim();
      const rawCard = document.getElementById('card-number').value.replace(/\s+/g, '');
      const expiry = document.getElementById('card-expiry').value.trim();
      const cvv = document.getElementById('card-cvv').value.trim();

      if (name.length < 3) {
        setFieldError('card-name', 'err-card-name', 'Enter the cardholder name (at least 3 characters).');
        errors.push('Cardholder name is missing or too short.');
      }

      if (!/^\d{16}$/.test(rawCard)) {
        setFieldError('card-number', 'err-card-number', 'Card number must be 16 digits.');
        errors.push('Invalid 16-digit card number.');
      } else if (/^0+$/.test(rawCard)) {
        setFieldError('card-number', 'err-card-number', 'This card number was declined by the issuer.');
        errors.push('Card declined: test failure card number.');
      }

      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
        setFieldError('card-expiry', 'err-card-expiry', 'Use MM/YY format (e.g. 08/28).');
        errors.push('Invalid expiry date format.');
      } else {
        const parts = expiry.split('/');
        const expMonth = parseInt(parts[0], 10);
        const expYear = 2000 + parseInt(parts[1], 10);
        const now = new Date();
        if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
          setFieldError('card-expiry', 'err-card-expiry', 'This card has expired.');
          errors.push('Card is expired.');
        }
      }

      if (!/^\d{3,4}$/.test(cvv) || cvv === '000' || cvv === '0000') {
        setFieldError('card-cvv', 'err-card-cvv', 'Enter a valid 3 or 4 digit CVV (not 000).');
        errors.push('Invalid CVV security code.');
      }
    } else if (activeMethod === 'jazzcash') {
      const phone = document.getElementById('jc-phone').value.trim();
      const mpin = document.getElementById('jc-mpin').value.trim();

      if (!/^03\d{9}$/.test(phone)) {
        setFieldError('jc-phone', 'err-jc-phone', 'Enter a valid 11-digit Pakistani mobile number (03XXXXXXXXX).');
        errors.push('Invalid JazzCash mobile number.');
      }
      if (!/^\d{4}$/.test(mpin) || mpin === '0000') {
        setFieldError('jc-mpin', 'err-jc-mpin', 'Enter your 4-digit JazzCash MPIN.');
        errors.push('Invalid JazzCash MPIN.');
      }
    } else if (activeMethod === 'easypaisa') {
      const phone = document.getElementById('ep-phone').value.trim();
      const mpin = document.getElementById('ep-mpin').value.trim();

      if (!/^03\d{9}$/.test(phone)) {
        setFieldError('ep-phone', 'err-ep-phone', 'Enter a valid 11-digit Pakistani mobile number (03XXXXXXXXX).');
        errors.push('Invalid EasyPaisa mobile number.');
      }
      if (!/^\d{4}$/.test(mpin) || mpin === '0000') {
        setFieldError('ep-mpin', 'err-ep-mpin', 'Enter your 4-digit EasyPaisa PIN.');
        errors.push('Invalid EasyPaisa PIN.');
      }
    }

    return errors;
  }

  /* ---- Save Confirmed Booking to LocalStorage ---- */
  function saveConfirmedBooking(bookingRef) {
    const user = getSavedUser();
    const methodLabels = {
      card: 'Credit / Debit Card',
      jazzcash: 'JazzCash Mobile Wallet',
      easypaisa: 'EasyPaisa Mobile Wallet'
    };

    const record = {
      ref: bookingRef,
      userEmail: user ? user.email : 'guest@cineverse.example',
      movieTitle: currentBooking.movieTitle,
      poster: currentBooking.poster,
      cinema: currentBooking.cinema,
      date: currentBooking.date,
      time: currentBooking.time,
      seats: currentBooking.seats,
      total: currentBooking.totals.total,
      paymentMethod: methodLabels[activeMethod] || 'Card',
      status: 'Confirmed',
      bookedAt: new Date().toISOString()
    };

    try {
      const existing = JSON.parse(localStorage.getItem(BOOKINGS_KEY)) || [];
      existing.unshift(record);
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(existing));
    } catch {
      /* Ignore storage quota errors */
    }

    return record;
  }

  /* ---- Draw Deterministic Ticket QR Code on Canvas ---- */
  function drawTicketQR(text) {
    const canvas = document.getElementById('qr-canvas');
    if (!canvas || !canvas.getContext) return;

    const ctx = canvas.getContext('2d');
    const size = 140;
    const grid = 21;
    const cell = Math.floor(size / grid);
    canvas.width = grid * cell;
    canvas.height = grid * cell;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    function drawFinder(startX, startY) {
      ctx.fillStyle = '#071426';
      ctx.fillRect(startX * cell, startY * cell, 7 * cell, 7 * cell);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect((startX + 1) * cell, (startY + 1) * cell, 5 * cell, 5 * cell);
      ctx.fillStyle = '#071426';
      ctx.fillRect((startX + 2) * cell, (startY + 2) * cell, 3 * cell, 3 * cell);
    }

    drawFinder(0, 0);
    drawFinder(grid - 7, 0);
    drawFinder(0, grid - 7);

    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    ctx.fillStyle = '#071426';
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const inFinder =
          (r < 8 && c < 8) ||
          (r < 8 && c >= grid - 8) ||
          (r >= grid - 8 && c < 8);
        if (inFinder) continue;

        hash ^= (r * 31 + c * 17);
        hash = Math.imul(hash, 16777619);
        if ((hash >>> 0) % 2 === 0) {
          ctx.fillRect(c * cell, r * cell, cell, cell);
        }
      }
    }
  }

  /* ---- Populate Confirmed Ticket View ---- */
  function renderConfirmedTicket(record) {
    document.getElementById('ticket-ref').textContent = record.ref;
    document.getElementById('ticket-movie').textContent = record.movieTitle;
    document.getElementById('ticket-cinema').textContent = record.cinema;
    document.getElementById('ticket-datetime').textContent = record.date + ' • ' + record.time;
    document.getElementById('ticket-seats').textContent = record.seats.join(', ');
    document.getElementById('ticket-method').textContent = record.paymentMethod;
    document.getElementById('ticket-total').textContent = formatCurrency(record.total);
    drawTicketQR(record.ref + '|' + record.movieTitle + '|' + record.seats.join(','));
  }

  /* ---- Checkout Form Submit -> 4-State Flow ---- */
  function initCheckoutSubmit() {
    const form = document.getElementById('payment-form');
    const tryAgainBtn = document.getElementById('btn-try-again');

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const errors = validatePaymentFields();

        // Transition to State 2: Processing
        showState('panel-processing');

        setTimeout(function () {
          if (errors.length > 0) {
            // Transition to State 3: Error
            const detailEl = document.getElementById('error-message-detail');
            detailEl.innerHTML = '<strong>Payment could not be completed:</strong><br>' + errors.join('<br>');
            showState('panel-error');
          } else {
            // Transition to State 4: Order Confirmed
            const ref = 'CV-' + Math.floor(100000 + Math.random() * 900000);
            const record = saveConfirmedBooking(ref);
            renderConfirmedTicket(record);
            showState('panel-confirmed');
          }
        }, 1600);
      });
    }

    if (tryAgainBtn) {
      tryAgainBtn.addEventListener('click', function () {
        showState('panel-checkout');
      });
    }
  }

  /* ---- Mobile Menu Toggle ---- */
  function initMobileMenu() {
    const toggle = document.getElementById('nav-toggle');
    const menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', function () {
      const isOpen = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  /* ---- Initialize Page ---- */
  document.addEventListener('DOMContentLoaded', function () {
    initMobileMenu();
    renderSummary();
    initPaymentTabs();
    initInputFormatting();
    initCheckoutSubmit();
  });
})();

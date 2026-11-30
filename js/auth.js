/* =================================================================
   auth.js — Login & Sign Up Page
   CineVerse | Person 4: Payments & User Accounts
   Handles tab switching, live + submit validation, password strength,
   forgot password modal, and localStorage user persistence.
   ================================================================= */

(function () {
  'use strict';

  const USERS_KEY = 'cineverse_users';
  const CURRENT_USER_KEY = 'cineverse_current_user';

  /* ---- Seed a Demo Account so Viva / Testing Works Immediately ---- */
  function getUsers() {
    try {
      const users = JSON.parse(localStorage.getItem(USERS_KEY));
      if (Array.isArray(users) && users.length > 0) return users;
    } catch {
      /* fall through */
    }
    const defaultUsers = [
      {
        name: 'Ayesha Khan',
        handle: 'ayesha.k',
        email: 'ayesha@cineverse.example',
        password: 'Password123',
        memberSince: 'Nov 2026',
        tier: 'CineVerse Gold'
      }
    ];
    localStorage.setItem(USERS_KEY, JSON.stringify(defaultUsers));
    return defaultUsers;
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function setCurrentUser(user) {
    const safeUser = {
      name: user.name,
      handle: user.handle,
      email: user.email,
      memberSince: user.memberSince || 'Nov 2026',
      tier: user.tier || 'CineVerse Member'
    };
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(safeUser));
  }

  /* ---- Validation Helpers ---- */
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function showFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(errorId);
    if (input) input.classList.add('has-error');
    if (err) {
      err.textContent = message;
      err.classList.add('is-visible');
    }
  }

  function clearFieldError(inputId, errorId) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(errorId);
    if (input) input.classList.remove('has-error');
    if (err) err.classList.remove('is-visible');
  }

  function showFormAlert(alertId, type, message) {
    const el = document.getElementById(alertId);
    if (!el) return;
    el.className = 'form-alert form-alert--' + type;
    el.textContent = message;
    el.style.display = 'flex';
  }

  function hideFormAlert(alertId) {
    const el = document.getElementById(alertId);
    if (el) el.style.display = 'none';
  }

  /* ---- Tab Switching ("Welcome Back!" vs "New Here?") ---- */
  function switchTab(tabName) {
    document.querySelectorAll('.auth-tab-btn').forEach(function (btn) {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    document.querySelectorAll('.auth-tab-panel').forEach(function (panel) {
      panel.classList.toggle('is-active', panel.id === 'panel-' + tabName);
    });

    hideFormAlert('login-alert');
    hideFormAlert('signup-alert');
  }

  function initTabs() {
    document.querySelectorAll('.auth-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.dataset.tab);
      });
    });

    const toSignup = document.getElementById('switch-to-signup');
    const toLogin = document.getElementById('switch-to-login');
    if (toSignup) toSignup.addEventListener('click', function () { switchTab('signup'); });
    if (toLogin) toLogin.addEventListener('click', function () { switchTab('login'); });

    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'signup') {
      switchTab('signup');
    }
  }

  /* ---- Show/Hide Password Buttons ---- */
  function initPasswordToggles() {
    document.querySelectorAll('.pw-toggle-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetId = btn.dataset.target;
        const input = document.getElementById(targetId);
        if (!input) return;
        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
        btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
      });
    });
  }

  /* ---- Password Strength Meter ---- */
  function initPasswordStrength() {
    const pwInput = document.getElementById('signup-password');
    const bar = document.getElementById('pw-strength-bar');
    const label = document.getElementById('pw-strength-label');
    if (!pwInput || !bar || !label) return;

    pwInput.addEventListener('input', function () {
      const val = pwInput.value;
      let score = 0;
      if (val.length >= 6) score++;
      if (val.length >= 10) score++;
      if (/[A-Z]/.test(val) && /[0-9]/.test(val)) score++;
      if (/[^A-Za-z0-9]/.test(val)) score++;

      const states = [
        { width: '0%', color: 'transparent', text: '' },
        { width: '25%', color: '#FF6B6B', text: 'Weak' },
        { width: '50%', color: '#FFC531', text: 'Fair' },
        { width: '75%', color: '#2878FF', text: 'Good' },
        { width: '100%', color: '#4CAF50', text: 'Strong' }
      ];

      const state = val.length === 0 ? states[0] : states[Math.max(1, score)];
      bar.style.width = state.width;
      bar.style.background = state.color;
      label.textContent = state.text;
      label.style.color = state.color;
    });
  }

  /* ---- Login Form Handler ---- */
  function initLoginForm() {
    const form = document.getElementById('login-form');
    if (!form) return;

    const emailEl = document.getElementById('login-email');
    const pwEl = document.getElementById('login-password');

    emailEl.addEventListener('blur', function () {
      const val = emailEl.value.trim();
      if (!val) showFieldError('login-email', 'err-login-email', 'Email is required.');
      else if (!isValidEmail(val)) showFieldError('login-email', 'err-login-email', 'Enter a valid email address.');
      else clearFieldError('login-email', 'err-login-email');
    });

    pwEl.addEventListener('input', function () {
      if (pwEl.value.length > 0) clearFieldError('login-password', 'err-login-password');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      hideFormAlert('login-alert');

      const email = emailEl.value.trim().toLowerCase();
      const password = pwEl.value;
      let valid = true;

      if (!email || !isValidEmail(email)) {
        showFieldError('login-email', 'err-login-email', 'Please enter a valid email address.');
        valid = false;
      } else {
        clearFieldError('login-email', 'err-login-email');
      }

      if (!password || password.length < 6) {
        showFieldError('login-password', 'err-login-password', 'Password must be at least 6 characters.');
        valid = false;
      } else {
        clearFieldError('login-password', 'err-login-password');
      }

      if (!valid) return;

      const users = getUsers();
      const matched = users.find(function (u) {
        return u.email.toLowerCase() === email && u.password === password;
      });

      if (!matched) {
        showFormAlert('login-alert', 'error', 'Incorrect email or password. Try ayesha@cineverse.example / Password123 or create a new account.');
        return;
      }

      setCurrentUser(matched);
      showFormAlert('login-alert', 'success', 'Welcome back, ' + matched.name + '! Redirecting to your profile...');
      setTimeout(function () {
        window.location.href = 'profile.html';
      }, 900);
    });
  }

  /* ---- Sign Up Form Handler ---- */
  function initSignupForm() {
    const form = document.getElementById('signup-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      hideFormAlert('signup-alert');

      const name = document.getElementById('signup-name').value.trim();
      const email = document.getElementById('signup-email').value.trim().toLowerCase();
      const handleInput = document.getElementById('signup-handle').value.trim();
      const password = document.getElementById('signup-password').value;
      const confirm = document.getElementById('signup-confirm').value;
      const terms = document.getElementById('signup-terms').checked;

      let valid = true;

      if (name.length < 2) {
        showFieldError('signup-name', 'err-signup-name', 'Full name must be at least 2 characters.');
        valid = false;
      } else {
        clearFieldError('signup-name', 'err-signup-name');
      }

      if (!email || !isValidEmail(email)) {
        showFieldError('signup-email', 'err-signup-email', 'Enter a valid email address.');
        valid = false;
      } else {
        clearFieldError('signup-email', 'err-signup-email');
      }

      if (password.length < 6) {
        showFieldError('signup-password', 'err-signup-password', 'Password must be at least 6 characters.');
        valid = false;
      } else {
        clearFieldError('signup-password', 'err-signup-password');
      }

      if (confirm !== password) {
        showFieldError('signup-confirm', 'err-signup-confirm', 'Passwords do not match.');
        valid = false;
      } else {
        clearFieldError('signup-confirm', 'err-signup-confirm');
      }

      if (!terms) {
        showFieldError('signup-terms', 'err-signup-terms', 'Please accept the Terms & Privacy Policy.');
        valid = false;
      } else {
        clearFieldError('signup-terms', 'err-signup-terms');
      }

      if (!valid) return;

      const users = getUsers();
      if (users.some(function (u) { return u.email.toLowerCase() === email; })) {
        showFormAlert('signup-alert', 'error', 'An account with this email already exists. Please log in instead.');
        return;
      }

      const generatedHandle = handleInput
        ? handleInput.replace(/^@/, '')
        : name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'member';

      const newUser = {
        name: name,
        handle: generatedHandle,
        email: email,
        password: password,
        memberSince: 'Nov 2026',
        tier: 'CineVerse Member'
      };

      users.push(newUser);
      saveUsers(users);
      setCurrentUser(newUser);

      showFormAlert('signup-alert', 'success', 'Account created! Taking you to your CineVerse profile...');
      setTimeout(function () {
        window.location.href = 'profile.html';
      }, 900);
    });
  }

  /* ---- Forgot Password Modal ---- */
  function initForgotModal() {
    const openBtn = document.getElementById('open-forgot-modal');
    const modal = document.getElementById('forgot-modal');
    const closeBtn = document.getElementById('close-forgot-modal');
    const form = document.getElementById('forgot-form');

    if (!openBtn || !modal) return;

    openBtn.addEventListener('click', function (e) {
      e.preventDefault();
      hideFormAlert('forgot-alert');
      clearFieldError('forgot-email', 'err-forgot-email');
      modal.classList.add('is-open');
      document.getElementById('forgot-email').focus();
    });

    function closeModal() {
      modal.classList.remove('is-open');
    }

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const email = document.getElementById('forgot-email').value.trim();
        if (!email || !isValidEmail(email)) {
          showFieldError('forgot-email', 'err-forgot-email', 'Enter a valid email address.');
          return;
        }
        clearFieldError('forgot-email', 'err-forgot-email');
        showFormAlert('forgot-alert', 'success', 'If an account matches ' + email + ', a password reset link has been sent.');
      });
    }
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
    initTabs();
    initPasswordToggles();
    initPasswordStrength();
    initLoginForm();
    initSignupForm();
    initForgotModal();
  });
})();

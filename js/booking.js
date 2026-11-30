/**
 * CineVerse - Booking Flow & Cinema Selection Logic
 * Pure vanilla JavaScript for navigation, dynamic cinema rendering,
 * city filtering, and persisting booking state in localStorage.
 */

(function () {
  "use strict";

  // ---------------------------------------------------------------------------
  // 1. Constants & localStorage Keys
  // ---------------------------------------------------------------------------
  const DEFAULT_CITY = "Islamabad";
  const STORAGE_KEYS = {
    BOOKING_STATE: "cineverse_booking_state",
    SELECTED_CITY: "cineverse_selected_city",
    SELECTED_CINEMA: "cineverse_selected_cinema",
    SELECTED_MOVIE: "cineverse_selected_movie",
    SELECTED_DATE: "cineverse_selected_date",
    SELECTED_TIME: "cineverse_selected_time"
  };

  // ---------------------------------------------------------------------------
  // 2. Data Arrays (Cinemas, Movies, Dates, Show Timings)
  // ---------------------------------------------------------------------------
  const CINEMAS_DATA = [
    {
      id: "cineplex-blue-area",
      name: "Cineplex Blue Area",
      city: "Islamabad",
      area: "Jinnah Avenue, Blue Area",
      distanceKm: 2.4,
      distanceText: "2.4 km away",
      screens: 5,
      rating: "4.7",
      features: ["4K Laser", "Dolby Digital", "Snack Bar"],
      imageFile: "cineplex-blue-area.svg"
    },
    {
      id: "centaurus-cinema",
      name: "Centaurus Cinema",
      city: "Islamabad",
      area: "The Centaurus Mall, Sector F-8",
      distanceKm: 4.1,
      distanceText: "4.1 km away",
      screens: 6,
      rating: "4.8",
      features: ["IMAX", "Dolby Atmos", "VIP Lounge"],
      imageFile: "centaurus-cinema.svg"
    },
    {
      id: "f9-arena",
      name: "F-9 Arena",
      city: "Islamabad",
      area: "Fatima Jinnah Park, Sector F-9",
      distanceKm: 5.8,
      distanceText: "5.8 km away",
      screens: 4,
      rating: "4.6",
      features: ["3D Ready", "Recliner Seats", "Free Parking"],
      imageFile: "f9-arena.svg"
    },
    {
      id: "bahria-cinegold-rwp",
      name: "CineGold Plex Rawalpindi",
      city: "Rawalpindi",
      area: "Bahria Town Phase 7",
      distanceKm: 16.5,
      distanceText: "16.5 km away",
      screens: 5,
      rating: "4.5",
      features: ["Gold Lounge", "Dolby Atmos", "3D"],
      imageFile: "cinema-default.svg"
    },
    {
      id: "cue-cinemas-lhr",
      name: "Cue Cinemas Gulberg",
      city: "Lahore",
      area: "Main Boulevard, Gulberg III",
      distanceKm: 3.2,
      distanceText: "3.2 km away",
      screens: 7,
      rating: "4.8",
      features: ["IMAX", "4K Projection", "Valet Parking"],
      imageFile: "cinema-default.svg"
    },
    {
      id: "nueplex-khi",
      name: "Nueplex Cinemas DHA",
      city: "Karachi",
      area: "Khayaban-e-Jami, DHA Phase 8",
      distanceKm: 4.9,
      distanceText: "4.9 km away",
      screens: 8,
      rating: "4.7",
      features: ["Ultra Screen", "Dolby Atmos", "Cafe"],
      imageFile: "cinema-default.svg"
    }
  ];

  const MOVIES_DATA = [
    {
      id: "cosmic-horizon",
      title: "Cosmic Horizon",
      genre: "Sci-Fi \u2022 Adventure",
      duration: "2h 28m",
      rating: "PG-13",
      language: "English (IMAX / 2D)",
      synopsis:
        "A deep-space exploration crew charts a wormhole beyond the edge of the solar system in search of a habitable world.",
      posterFile: "movie-poster.svg"
    },
    {
      id: "neon-shadows",
      title: "Neon Shadows",
      genre: "Action \u2022 Thriller",
      duration: "2h 12m",
      rating: "PG-13",
      language: "English (Dolby Atmos)",
      synopsis:
        "An undercover cyber-investigator races across a rain-soaked metropolis to stop a city-wide blackout before midnight.",
      posterFile: "movie-neon-shadows.svg"
    }
  ];

  const SHOW_DATES = [
    { id: "fri-21", day: "Fri", dateNum: "21", label: "Fri 21" },
    { id: "sat-22", day: "Sat", dateNum: "22", label: "Sat 22" },
    { id: "sun-23", day: "Sun", dateNum: "23", label: "Sun 23" }
  ];

  const SHOW_TIMINGS = [
    { id: "11-00-am", time: "11:00 AM", hall: "Hall 1 \u2022 Standard 2D" },
    { id: "02-00-pm", time: "2:00 PM",  hall: "Hall 2 \u2022 3D Laser" },
    { id: "05-00-pm", time: "5:00 PM",  hall: "Hall 3 \u2022 Dolby Atmos" },
    { id: "08-00-pm", time: "8:00 PM",  hall: "Hall 1 \u2022 IMAX" },
    { id: "11-00-pm", time: "11:00 PM", hall: "Hall 4 \u2022 VIP Recliner" }
  ];

  // ---------------------------------------------------------------------------
  // 3. Helper Functions (Paths & localStorage)
  // ---------------------------------------------------------------------------

  /**
   * Resolves the correct relative image folder depending on whether the
   * current page lives inside /pages/ or at the project root.
   */
  function getImageBasePath() {
    return window.location.pathname.includes("/pages/") ? "../images/" : "images/";
  }

  /**
   * Safely reads the saved booking object from localStorage.
   * Returns null if unavailable (private browsing) or JSON is corrupt.
   */
  function getSavedBookingState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEYS.BOOKING_STATE);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  /**
   * Saves the selected city and cinema details to localStorage.
   */
  function saveSelectedCinema(city, cinema) {
    var existingState = getSavedBookingState() || {};
    var updatedState = Object.assign({}, existingState, {
      city:         city,
      cinemaId:     cinema.id,
      cinemaName:   cinema.name,
      cinemaArea:   cinema.area,
      distanceText: cinema.distanceText,
      updatedAt:    new Date().toISOString()
    });
    try {
      localStorage.setItem(STORAGE_KEYS.BOOKING_STATE,   JSON.stringify(updatedState));
      localStorage.setItem(STORAGE_KEYS.SELECTED_CITY,   city);
      localStorage.setItem(STORAGE_KEYS.SELECTED_CINEMA, cinema.name);
    } catch (e) {
      // Silently swallow — user will see the fallback prompt on the next page
    }
  }

  /**
   * Saves the selected movie, date, and showtime to localStorage.
   * Merges into existing booking state so cinema data is never overwritten.
   */
  function saveTimingSelection(movie, dateObj, timingObj) {
    var existingState = getSavedBookingState() || {};
    var updatedState = Object.assign({}, existingState, {
      movieId:    movie.id,
      movieTitle: movie.title,
      dateId:     dateObj.id,
      dateLabel:  dateObj.label,
      timeId:     timingObj.id,
      timeLabel:  timingObj.time,
      timingHall: timingObj.hall,
      updatedAt:  new Date().toISOString()
    });
    try {
      localStorage.setItem(STORAGE_KEYS.BOOKING_STATE,  JSON.stringify(updatedState));
      localStorage.setItem(STORAGE_KEYS.SELECTED_MOVIE, movie.title);
      localStorage.setItem(STORAGE_KEYS.SELECTED_DATE,  dateObj.label);
      localStorage.setItem(STORAGE_KEYS.SELECTED_TIME,  timingObj.time);
    } catch (e) {
      // Silently swallow
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Shared Mobile Hamburger Menu
  // ---------------------------------------------------------------------------

  function initMobileMenu() {
    var hamburgerBtn = document.getElementById("hamburgerBtn");
    var navMenu      = document.getElementById("primaryNav");

    if (!hamburgerBtn || !navMenu) { return; }

    function setMenuOpen(isOpen) {
      hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
      navMenu.classList.toggle("is-open", isOpen);
    }

    hamburgerBtn.addEventListener("click", function () {
      var currentlyExpanded = hamburgerBtn.getAttribute("aria-expanded") === "true";
      setMenuOpen(!currentlyExpanded);
    });

    // Close menu when a nav link is clicked on small screens
    navMenu.querySelectorAll(".nav-link").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenuOpen(false);
      });
    });

    // Close menu on Escape key — return focus to hamburger button
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && hamburgerBtn.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
        hamburgerBtn.focus();
      }
    });

    // Close menu when clicking outside the nav area
    document.addEventListener("click", function (event) {
      if (
        hamburgerBtn.getAttribute("aria-expanded") === "true" &&
        !navMenu.contains(event.target) &&
        !hamburgerBtn.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Select Cinema Page (pages/select-cinema.html)
  // ---------------------------------------------------------------------------

  /**
   * Builds a single semantic <article> card element for a cinema object.
   */
  function createCinemaCard(cinema, savedCinemaId, onSelectCinema) {
    var isSelected = savedCinemaId === cinema.id;

    var card = document.createElement("article");
    card.className = "cinema-card";
    card.setAttribute("aria-label",
      cinema.name + (isSelected ? " (currently selected)" : ""));
    if (isSelected) { card.classList.add("is-selected"); }

    // Media wrapper with cinema illustration & distance badge
    var media = document.createElement("div");
    media.className = "cinema-card-media";

    var img = document.createElement("img");
    img.src     = getImageBasePath() + cinema.imageFile;
    img.alt     = cinema.name + " cinema";
    img.loading = "lazy";

    var distanceBadge = document.createElement("span");
    distanceBadge.className  = "distance-badge";
    distanceBadge.textContent = cinema.distanceText;
    distanceBadge.setAttribute("aria-label", cinema.distanceText + " from your location");

    media.append(img, distanceBadge);

    // Card content body
    var body = document.createElement("div");
    body.className = "cinema-card-body";

    var header = document.createElement("div");
    header.className = "cinema-card-header";

    var title = document.createElement("h2");
    title.className  = "cinema-title";
    title.textContent = cinema.name;

    var rating = document.createElement("span");
    rating.className = "cinema-rating";
    rating.setAttribute("aria-label", "Rating " + cinema.rating + " out of 5");
    rating.textContent = "\u2605 " + cinema.rating;

    header.append(title, rating);

    var location = document.createElement("p");
    location.className  = "cinema-location";
    location.textContent = cinema.area + ", " + cinema.city;

    var metaList = document.createElement("div");
    metaList.className = "cinema-meta";
    metaList.setAttribute("aria-label", "Features: " + cinema.features.join(", "));
    cinema.features.forEach(function (feature) {
      var tag = document.createElement("span");
      tag.className  = "feature-tag";
      tag.textContent = feature;
      tag.setAttribute("aria-hidden", "true"); // parent div has the aria-label
      metaList.appendChild(tag);
    });

    // Footer with screen count and action button
    var footer = document.createElement("div");
    footer.className = "cinema-card-footer";

    var screensInfo = document.createElement("span");
    screensInfo.className  = "screens-info";
    screensInfo.textContent = cinema.screens + " Screens Available";

    var selectBtn = document.createElement("button");
    selectBtn.type        = "button";
    selectBtn.className   = "btn btn-primary";
    selectBtn.textContent = isSelected ? "Selected \u2713" : "Select Cinema";
    selectBtn.setAttribute(
      "aria-label",
      isSelected
        ? cinema.name + " (currently selected) — continue to show timings"
        : "Select " + cinema.name + " as your cinema"
    );
    selectBtn.addEventListener("click", function () {
      onSelectCinema(cinema);
    });

    footer.append(screensInfo, selectBtn);
    body.append(header, location, metaList, footer);
    card.append(media, body);

    return card;
  }

  /**
   * Initializes city dropdown, renders cinema cards, and handles selection.
   */
  function initSelectCinemaPage() {
    var citySelect           = document.getElementById("citySelect");
    var cinemaGrid           = document.getElementById("cinemaGrid");
    var resultsCount         = document.getElementById("resultsCount");
    var savedSelectionBanner = document.getElementById("savedSelectionBanner");

    // Only run on select-cinema.html
    if (!citySelect || !cinemaGrid) { return; }

    var savedState = getSavedBookingState();
    var hasValidSavedCity = savedState && savedState.city && Array.prototype.some.call(
      citySelect.options,
      function (opt) { return opt.value === savedState.city; }
    );
    citySelect.value = hasValidSavedCity ? savedState.city : DEFAULT_CITY;

    function updateSavedBanner() {
      if (!savedSelectionBanner) { return; }
      var latest = getSavedBookingState();
      if (latest && latest.cinemaName) {
        savedSelectionBanner.hidden   = false;
        savedSelectionBanner.textContent =
          "Last selected: " + latest.cinemaName + " (" + latest.city + ")";
      } else {
        savedSelectionBanner.hidden = true;
      }
    }

    function handleCinemaSelect(cinema) {
      saveSelectedCinema(citySelect.value, cinema);
      window.location.href = "show-timings.html";
    }

    function renderCinemasForCity(selectedCity) {
      var matchingCinemas = CINEMAS_DATA.filter(function (cinema) {
        return cinema.city === selectedCity;
      });

      cinemaGrid.innerHTML = "";

      if (resultsCount) {
        var label = matchingCinemas.length === 1 ? "cinema" : "cinemas";
        resultsCount.textContent =
          "Showing " + matchingCinemas.length + " " + label + " in " + selectedCity;
      }

      if (matchingCinemas.length === 0) {
        var empty = document.createElement("p");
        empty.className  = "empty-state";
        empty.textContent =
          "No cinemas found for " + selectedCity + " yet. Please check back soon.";
        cinemaGrid.appendChild(empty);
        return;
      }

      var currentSaved  = getSavedBookingState();
      var savedCinemaId = currentSaved ? currentSaved.cinemaId : null;

      matchingCinemas.forEach(function (cinema) {
        var card = createCinemaCard(cinema, savedCinemaId, handleCinemaSelect);
        cinemaGrid.appendChild(card);
      });
    }

    citySelect.addEventListener("change", function (event) {
      renderCinemasForCity(event.target.value);
    });

    updateSavedBanner();
    renderCinemasForCity(citySelect.value);
  }

  // ---------------------------------------------------------------------------
  // 6. Show Timings Page (pages/show-timings.html)
  // ---------------------------------------------------------------------------

  function initShowTimingsPage() {
    // Guard — only run on the page that has this root element
    if (!document.getElementById("showTimingsPage")) { return; }

    // ---- 1. Cinema context banner ----------------------------------------
    var banner           = document.getElementById("selectedCinemaBanner");
    var cinemaTitle      = document.getElementById("selectedCinemaTitle");
    var cinemaMeta       = document.getElementById("selectedCinemaMeta");
    var changeCinemaLink = document.getElementById("changeCinemaLink");
    var savedState       = getSavedBookingState();

    if (savedState && savedState.cinemaName) {
      cinemaTitle.textContent = savedState.cinemaName;
      cinemaMeta.textContent  =
        (savedState.cinemaArea || "") + " \u2022 " + (savedState.city || "") +
        (savedState.distanceText ? " (" + savedState.distanceText + ")" : "");
    } else {
      // No cinema in localStorage — show friendly warning with back link
      cinemaTitle.textContent = "No cinema selected";
      // Build fallback safely (no raw innerHTML with user data)
      cinemaMeta.textContent = "Please ";
      var backLink = document.createElement("a");
      backLink.href      = "select-cinema.html";
      backLink.className = "fallback-link";
      backLink.textContent = "go back and choose a cinema";
      cinemaMeta.appendChild(backLink);
      cinemaMeta.appendChild(document.createTextNode(" first."));
      if (banner) { banner.classList.add("is-warning"); }
      if (changeCinemaLink) { changeCinemaLink.textContent = "Select Cinema"; }
    }

    // ---- 2. Local page state (restore valid selections from localStorage) --
    var hasSavedMovie = savedState && MOVIES_DATA.some(function (m) { return m.id === savedState.movieId; });
    var hasSavedDate  = savedState && SHOW_DATES.some(function (d) { return d.id === savedState.dateId; });
    var hasSavedTime  = savedState && SHOW_TIMINGS.some(function (t) { return t.id === savedState.timeId; });

    var activeMovieId = hasSavedMovie ? savedState.movieId : MOVIES_DATA[0].id;
    var activeDateId  = hasSavedDate  ? savedState.dateId  : null;
    var activeTimeId  = hasSavedTime  ? savedState.timeId  : null;

    // ---- 3. Helper — update the live summary strip -----------------------
    function updateSummary() {
      var dateObj = SHOW_DATES.find(function (d) { return d.id === activeDateId; });
      var timeObj = SHOW_TIMINGS.find(function (t) { return t.id === activeTimeId; });
      document.getElementById("summaryDate").textContent =
        dateObj ? dateObj.label : "Not selected";
      document.getElementById("summaryTime").textContent =
        timeObj ? timeObj.time  : "Not selected";
    }

    // ---- 4. Helper — update poster + details when movie changes ----------
    function renderMovieDetails(movieId) {
      var movie = MOVIES_DATA.find(function (m) { return m.id === movieId; }) || MOVIES_DATA[0];

      var imgEl = document.getElementById("moviePosterImg");
      imgEl.src = getImageBasePath() + movie.posterFile;
      imgEl.alt = movie.title + " movie poster";

      document.getElementById("movieTitle").textContent    = movie.title;
      document.getElementById("movieSynopsis").textContent = movie.synopsis;

      var badgesEl = document.getElementById("movieMetaBadges");
      badgesEl.innerHTML = "";
      [movie.rating, movie.duration, movie.language].forEach(function (text) {
        var tag = document.createElement("span");
        tag.className   = "feature-tag";
        tag.textContent = text;
        badgesEl.appendChild(tag);
      });

      document.getElementById("summaryMovie").textContent = movie.title;
    }

    // ---- 5. Render movie-switcher pill buttons ----------------------------
    var movieSwitcher = document.getElementById("movieSwitcher");
    MOVIES_DATA.forEach(function (movie) {
      var btn = document.createElement("button");
      btn.type        = "button";
      btn.className   = "movie-pill-btn" + (movie.id === activeMovieId ? " is-active" : "");
      btn.textContent = movie.title;
      btn.setAttribute("aria-label",   "Select movie: " + movie.title);
      btn.setAttribute("aria-pressed", String(movie.id === activeMovieId));

      btn.addEventListener("click", function () {
        activeMovieId = movie.id;
        movieSwitcher.querySelectorAll(".movie-pill-btn").forEach(function (b) {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("is-active");
        btn.setAttribute("aria-pressed", "true");
        renderMovieDetails(activeMovieId);
      });

      movieSwitcher.appendChild(btn);
    });

    // ---- 6. Render date selector buttons ---------------------------------
    var dateSelector = document.getElementById("dateSelector");
    SHOW_DATES.forEach(function (dateObj) {
      var isDateSelected = dateObj.id === activeDateId;
      var btn = document.createElement("button");
      btn.type           = "button";
      btn.className      = "date-btn" + (isDateSelected ? " is-selected" : "");
      btn.dataset.dateId = dateObj.id;
      btn.setAttribute("aria-label",   "Show date " + dateObj.label);
      btn.setAttribute("aria-pressed", String(isDateSelected));

      var daySpan = document.createElement("span");
      daySpan.className   = "date-btn-day";
      daySpan.textContent = dateObj.day;
      daySpan.setAttribute("aria-hidden", "true");

      var numSpan = document.createElement("span");
      numSpan.className   = "date-btn-num";
      numSpan.textContent = dateObj.dateNum;
      numSpan.setAttribute("aria-hidden", "true");

      btn.appendChild(daySpan);
      btn.appendChild(numSpan);

      btn.addEventListener("click", function () {
        activeDateId = dateObj.id;
        dateSelector.querySelectorAll(".date-btn").forEach(function (b) {
          b.classList.remove("is-selected");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("is-selected");
        btn.setAttribute("aria-pressed", "true");
        var msg = document.getElementById("timingValidationMsg");
        if (msg) { msg.hidden = true; }
        updateSummary();
      });

      dateSelector.appendChild(btn);
    });

    // ---- 7. Render showtime slot buttons ---------------------------------
    var timeGrid = document.getElementById("timeSlotGrid");
    SHOW_TIMINGS.forEach(function (timingObj) {
      var isTimeSelected = timingObj.id === activeTimeId;
      var btn = document.createElement("button");
      btn.type           = "button";
      btn.className      = "time-btn" + (isTimeSelected ? " is-selected" : "");
      btn.dataset.timeId = timingObj.id;
      btn.setAttribute("aria-label",   timingObj.time + " \u2014 " + timingObj.hall);
      btn.setAttribute("aria-pressed", String(isTimeSelected));

      var labelSpan = document.createElement("span");
      labelSpan.className   = "time-btn-label";
      labelSpan.textContent = timingObj.time;

      var subSpan = document.createElement("span");
      subSpan.className   = "time-btn-sub";
      subSpan.textContent = timingObj.hall;
      subSpan.setAttribute("aria-hidden", "true"); // already in aria-label above

      btn.appendChild(labelSpan);
      btn.appendChild(subSpan);

      btn.addEventListener("click", function () {
        activeTimeId = timingObj.id;
        timeGrid.querySelectorAll(".time-btn").forEach(function (b) {
          b.classList.remove("is-selected");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("is-selected");
        btn.setAttribute("aria-pressed", "true");
        var msg = document.getElementById("timingValidationMsg");
        if (msg) { msg.hidden = true; }
        updateSummary();
      });

      timeGrid.appendChild(btn);
    });

    // ---- 8. "Next" button — validate, save, then navigate ---------------
    var nextToSeatsBtn = document.getElementById("nextToSeatsBtn");
    if (nextToSeatsBtn) {
      nextToSeatsBtn.addEventListener("click", function () {
        var validationMsg = document.getElementById("timingValidationMsg");

        if (!activeDateId && !activeTimeId) {
          validationMsg.textContent = "Please select a date and showtime before continuing.";
          validationMsg.hidden = false;
          return;
        }
        if (!activeDateId) {
          validationMsg.textContent = "Please select a date to continue.";
          validationMsg.hidden = false;
          return;
        }
        if (!activeTimeId) {
          validationMsg.textContent = "Please select a showtime to continue.";
          validationMsg.hidden = false;
          return;
        }

        // All valid — persist and navigate
        validationMsg.hidden = true;
        var movie     = MOVIES_DATA.find(function (m) { return m.id === activeMovieId; });
        var dateObj   = SHOW_DATES.find(function (d) { return d.id === activeDateId; });
        var timingObj = SHOW_TIMINGS.find(function (t) { return t.id === activeTimeId; });
        saveTimingSelection(movie, dateObj, timingObj);
        window.location.href = "seat-selection.html";
      });
    }

    // ---- 9. Initial render on page load ----------------------------------
    renderMovieDetails(activeMovieId);
    updateSummary();
  }

  // ---------------------------------------------------------------------------
  // 7. Seat Selection Page Logic
  // ---------------------------------------------------------------------------

  function initSeatSelection() {
    var seatGrid      = document.getElementById("seatGrid");
    var totalPriceEl  = document.getElementById("totalPrice");
    var errorMsg      = document.getElementById("seatSelectionErrorMsg");
    var nextBtn       = document.getElementById("nextToConfirmBtn");
    var modal         = document.getElementById("bookingModal");
    var modalSeats    = document.getElementById("modalSeats");
    var modalCinema   = document.getElementById("modalCinema");
    var modalDateTime = document.getElementById("modalDateTime");
    var modalTotal    = document.getElementById("modalTotal");
    var modalClose    = document.getElementById("modalCloseBtn");

    // Guard — only run on the seat-selection page
    if (!seatGrid || !nextBtn || !modal) { return; }

    // Ensure modal is hidden on page load
    modal.hidden = true;

    var PRICE_PER_SEAT = 600;
    var MAX_SEATS      = 8;
    var ROWS           = ["A", "B", "C", "D", "E", "F"];
    var COLS           = 8;

    // Pre-booked seats — shown in red and unclickable
    var BOOKED_SEATS = ["A3", "B6", "C2", "C5", "D1", "D7", "E4", "F3", "F6"];

    // ----- Context / fallback -----------------------------------------------
    var savedState = getSavedBookingState() || {};
    var contextEl  = document.getElementById("bookingContextSummary");

    var missingCinema = !savedState.cinemaName;
    var missingTiming = !savedState.dateLabel || !savedState.timeLabel;

    if (missingCinema || missingTiming) {
      if (contextEl) {
        contextEl.classList.add("context-warning");
        // Build fallback using DOM nodes — no raw innerHTML with dynamic data
        contextEl.textContent = "Missing booking details. Please ";

        if (missingCinema) {
          var cinemaLink = document.createElement("a");
          cinemaLink.href      = "select-cinema.html";
          cinemaLink.className = "fallback-link";
          cinemaLink.textContent = "select a cinema";
          contextEl.appendChild(cinemaLink);
          if (missingTiming) {
            contextEl.appendChild(document.createTextNode(" and "));
            var timingLink = document.createElement("a");
            timingLink.href      = "show-timings.html";
            timingLink.className = "fallback-link";
            timingLink.textContent = "choose a showtime";
            contextEl.appendChild(timingLink);
          }
        } else {
          var timingLink2 = document.createElement("a");
          timingLink2.href      = "show-timings.html";
          timingLink2.className = "fallback-link";
          timingLink2.textContent = "choose a showtime";
          contextEl.appendChild(timingLink2);
        }
        contextEl.appendChild(document.createTextNode(" first."));
      }

      // Disable the confirm button while context is missing
      nextBtn.disabled = true;
      nextBtn.setAttribute("aria-disabled", "true");
      nextBtn.style.opacity = "0.5";
      nextBtn.style.cursor  = "not-allowed";
    } else {
      if (contextEl) {
        contextEl.classList.remove("context-warning");
        var strong = document.createElement("strong");
        strong.textContent = savedState.cinemaName;
        contextEl.textContent = "";
        contextEl.appendChild(strong);
        var summaryParts = [];
        if (savedState.movieTitle) { summaryParts.push(savedState.movieTitle); }
        summaryParts.push(savedState.dateLabel);
        summaryParts.push(savedState.timeLabel);
        contextEl.appendChild(document.createTextNode(" \u2022 " + summaryParts.join(" \u2022 ")));
      }
    }

    // Restore previously selected seats from localStorage (filter out invalid or booked)
    var validSeatPattern = /^[A-F][1-8]$/;
    var selectedSeats = Array.isArray(savedState.seats)
      ? savedState.seats.filter(function (seat) {
          return validSeatPattern.test(seat) && BOOKED_SEATS.indexOf(seat) === -1;
        })
      : [];
    var errorHideTimer = null;

    // ----- Render seat grid -------------------------------------------------
    function renderGrid() {
      seatGrid.innerHTML = "";
      ROWS.forEach(function (row, rowIdx) {
        var rowLabel = document.createElement("span");
        rowLabel.className   = "seat-row-label";
        rowLabel.setAttribute("aria-hidden", "true");
        rowLabel.textContent = row;

        var rowDiv = document.createElement("div");
        rowDiv.className = "seat-row";
        rowDiv.setAttribute("role",       "group");
        rowDiv.setAttribute("aria-label", "Row " + row);
        rowDiv.appendChild(rowLabel);

        for (var i = 1; i <= COLS; i++) {
          var seatId = row + i;
          var btn    = document.createElement("button");
          btn.type        = "button";
          btn.className   = "seat";
          btn.dataset.seat = seatId;
          btn.dataset.row  = String(rowIdx);
          btn.dataset.col  = String(i - 1);
          btn.textContent = seatId;

          if (BOOKED_SEATS.indexOf(seatId) > -1) {
            btn.classList.add("booked");
            btn.disabled = true;
            btn.setAttribute("aria-label",   "Seat " + seatId + " — booked, unavailable");
            btn.setAttribute("aria-pressed",  "false");
            btn.setAttribute("aria-disabled", "true");
          } else if (selectedSeats.indexOf(seatId) > -1) {
            btn.classList.add("selected");
            btn.setAttribute("aria-label",  "Seat " + seatId + " — selected, click to deselect");
            btn.setAttribute("aria-pressed", "true");
          } else {
            btn.setAttribute("aria-label",  "Seat " + seatId + " — available, click to select");
            btn.setAttribute("aria-pressed", "false");
          }

          btn.addEventListener("click", function () {
            toggleSeat(this.dataset.seat, this);
          });

          rowDiv.appendChild(btn);
        }
        seatGrid.appendChild(rowDiv);
      });
      updateTotal();
    }

    // Arrow-key navigation between seats in #seatGrid
    seatGrid.addEventListener("keydown", function (e) {
      var target = e.target;
      if (!target || !target.classList || !target.classList.contains("seat")) { return; }

      var rowIdx = parseInt(target.dataset.row, 10);
      var colIdx = parseInt(target.dataset.col, 10);
      var nextRow = rowIdx;
      var nextCol = colIdx;

      if (e.key === "ArrowRight")      { nextCol = Math.min(COLS - 1, colIdx + 1); }
      else if (e.key === "ArrowLeft")  { nextCol = Math.max(0, colIdx - 1); }
      else if (e.key === "ArrowDown")  { nextRow = Math.min(ROWS.length - 1, rowIdx + 1); }
      else if (e.key === "ArrowUp")    { nextRow = Math.max(0, rowIdx - 1); }
      else { return; }

      e.preventDefault();
      var nextSeat = seatGrid.querySelector(
        '.seat[data-row="' + nextRow + '"][data-col="' + nextCol + '"]'
      );
      if (nextSeat) { nextSeat.focus(); }
    });

    function toggleSeat(seat, button) {
      if (button.disabled) { return; }
      var idx = selectedSeats.indexOf(seat);
      if (idx > -1) {
        selectedSeats.splice(idx, 1);
        button.classList.remove("selected");
        button.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-label", "Seat " + seat + " — available, click to select");
      } else {
        if (selectedSeats.length >= MAX_SEATS) {
          if (errorMsg) {
            errorMsg.textContent = "Maximum " + MAX_SEATS + " seats allowed per booking!";
            errorMsg.hidden = false;
            if (errorHideTimer) { clearTimeout(errorHideTimer); }
            errorHideTimer = setTimeout(function () { errorMsg.hidden = true; }, 3500);
          }
          return;
        }
        selectedSeats.push(seat);
        button.classList.add("selected");
        button.setAttribute("aria-pressed", "true");
        button.setAttribute("aria-label", "Seat " + seat + " — selected, click to deselect");
      }
      if (errorMsg) { errorMsg.hidden = true; }
      persistSeats();
      updateTotal();
    }

    function updateTotal() {
      if (totalPriceEl) {
        totalPriceEl.textContent =
          "Total: Rs. " + (selectedSeats.length * PRICE_PER_SEAT);
      }
    }

    function persistSeats() {
      var state = getSavedBookingState() || {};
      state.seats = selectedSeats;
      try {
        localStorage.setItem(STORAGE_KEYS.BOOKING_STATE, JSON.stringify(state));
      } catch (e) {
        // Silently swallow
      }
    }

    // ----- Confirm button ---------------------------------------------------
    nextBtn.addEventListener("click", function () {
      if (nextBtn.disabled) { return; }

      if (selectedSeats.length === 0) {
        if (errorMsg) {
          errorMsg.textContent = "Select at least one seat to continue!";
          errorMsg.hidden = false;
        }
        return;
      }
      if (errorMsg) { errorMsg.hidden = true; }

      var state = getSavedBookingState() || {};
      if (modalSeats)   { modalSeats.textContent    = "Seats: "        + selectedSeats.join(", "); }
      if (modalCinema)  { modalCinema.textContent   = "Cinema: "       + (state.cinemaName || "\u2014"); }
      if (modalDateTime){ modalDateTime.textContent = "Date & Time: "  + (state.dateLabel  || "") + " at " + (state.timeLabel || ""); }
      if (modalTotal)   { modalTotal.textContent    = "Total: Rs. "    + (selectedSeats.length * PRICE_PER_SEAT); }

      modal.hidden = false;
      // Focus the close button for accessibility (trap focus in modal)
      if (modalClose) { modalClose.focus(); }
    });

    // ----- Modal close ------------------------------------------------------
    if (modalClose) {
      modalClose.addEventListener("click", function () {
        modal.hidden = true;
        nextBtn.focus();
      });
    }

    // Close modal on Escape key & trap Tab focus inside modal
    document.addEventListener("keydown", function (e) {
      if (modal.hidden) { return; }
      if (e.key === "Escape") {
        modal.hidden = true;
        nextBtn.focus();
      } else if (e.key === "Tab" && modalClose) {
        e.preventDefault();
        modalClose.focus();
      }
    });

    // Close modal on backdrop click (outside modal-content box)
    modal.addEventListener("click", function (e) {
      if (e.target === modal) {
        modal.hidden = true;
        nextBtn.focus();
      }
    });

    // ----- Initial render ---------------------------------------------------
    renderGrid();
  }

  // ---------------------------------------------------------------------------
  // 8. Bootstrap on DOMContentLoaded
  // ---------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", function () {
    initMobileMenu();
    initSelectCinemaPage();  // no-op on other pages (guards on required elements)
    initShowTimingsPage();   // no-op when #showTimingsPage element is absent
    initSeatSelection();     // no-op when seat grid elements are absent
  });
})();

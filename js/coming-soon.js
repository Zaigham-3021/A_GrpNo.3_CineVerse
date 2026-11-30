/* ==========================================================================
   CineVerse — Coming Soon, Movie Details & Trailer Interactivity
   --------------------------------------------------------------------------
   Manages:
   1. Upcoming movies dataset (merged with js/movie-data.js)
   2. 4-card Coming Soon carousel + live search filtering
   3. Desktop 3-view navigation (coming-soon -> details -> trailer) + URL hash
   4. Mobile Vertical layout synchronization
   5. Custom interactive HTML5/Canvas-style Trailer Player with Web Audio cue
   6. Booking state persistence in localStorage before navigating to booking
   ========================================================================== */

(function () {
  "use strict";

  const BOOKING_STORAGE_KEY = "cineverse_booking_state";
  const SELECTED_MOVIE_KEY = "cineverse_selected_movie";
  const CURRENT_USER_KEY = "cineverse_current_user";
  const TRAILER_DURATION = 24; // seconds for built-in interactive trailer reel

  /* Anticipated ratings & tagline beats for Coming Soon titles */
  const COMING_SOON_IDS = [
    "dune-part-three",
    "avatar-fire-and-ash",
    "wicked-for-good",
    "avengers-doomsday",
    "project-hail-mary",
    "violent-night-2",
    "the-angry-birds-movie-3",
    "the-gallerist"
  ];

  const ANTICIPATED_RATINGS = {
    "dune-part-three": 8.9,
    "wicked-for-good": 7.8,
    "avengers-doomsday": 8.7,
    "the-angry-birds-movie-3": 7.4,
    "the-gallerist": 7.6
  };

  /* Fallback dataset if js/movie-data.js is unavailable */
  const FALLBACK_MOVIES = [
    {
      id: "dune-part-three",
      title: "Dune: Part Three",
      status: "coming-soon",
      genres: ["Sci-Fi", "Adventure"],
      releaseDate: "2026-12-15",
      rating: 8.9,
      runtime: 150,
      overview: "Nearly two decades after he seized control of the Imperium, Paul Atreides faces the consequences of his reign as old allies return and betrayal lurks in every shadow.",
      poster: "assets/posters/dune-part-three.jpg",
      backdrop: "assets/backdrops/dune-part-three.jpg"
    },
    {
      id: "avatar-fire-and-ash",
      title: "Avatar: Fire and Ash",
      status: "coming-soon",
      genres: ["Sci-Fi", "Adventure", "Fantasy"],
      releaseDate: "2026-12-17",
      rating: 7.6,
      runtime: 198,
      overview: "Jake Sully and Neytiri face a new threat on Pandora: the Ash People, a fierce Na'vi tribe led by Varang, pushing their family to the edge.",
      poster: "assets/posters/avatar-fire-and-ash.jpg",
      backdrop: "assets/backdrops/avatar-fire-and-ash.jpg"
    },
    {
      id: "wicked-for-good",
      title: "Wicked: For Good",
      status: "coming-soon",
      genres: ["Fantasy", "Adventure", "Romance"],
      releaseDate: "2026-11-19",
      rating: 7.8,
      runtime: 137,
      overview: "As an angry mob rises against the Wicked Witch, Glinda and Elphaba must unite one last time to fulfill their shared destiny and change Oz forever.",
      poster: "assets/posters/wicked-for-good.jpg",
      backdrop: "assets/backdrops/wicked-for-good.jpg"
    },
    {
      id: "avengers-doomsday",
      title: "Avengers: Doomsday",
      status: "coming-soon",
      genres: ["Sci-Fi", "Action", "Adventure"],
      releaseDate: "2026-12-16",
      rating: 8.7,
      runtime: 165,
      overview: "Beloved heroes from three distinct universes are set on a deadly collision course and face an existential threat unlike anything they have ever encountered.",
      poster: "assets/posters/avengers-doomsday.jpg",
      backdrop: "assets/backdrops/avengers-doomsday.jpg"
    }
  ];

  /* Build the Coming Soon catalog cleanly */
  function buildCatalog() {
    const source = typeof MOVIES !== "undefined" && Array.isArray(MOVIES) ? MOVIES : FALLBACK_MOVIES;
    const byId = new Map(source.map((m) => [m.id, m]));

    const ordered = COMING_SOON_IDS
      .map((id) => byId.get(id))
      .filter(Boolean);

    source.forEach((m) => {
      if (m.status === "coming-soon" && !COMING_SOON_IDS.includes(m.id)) {
        ordered.push(m);
      }
    });

    return ordered.map((movie) => ({
      ...movie,
      displayRating: movie.rating !== null && movie.rating !== undefined
        ? movie.rating
        : (ANTICIPATED_RATINGS[movie.id] || 8.5)
    }));
  }

  const catalog = buildCatalog();

  /* Format helpers matching the prototype ("2hr 46min", "1-3-2026") */
  function formatDuration(minutes) {
    if (!minutes) return "TBA";
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hrs > 0 ? `${hrs}hr ${mins}min` : `${mins}min`;
  }

  function formatReleaseDate(isoDate) {
    if (!isoDate) return "TBA";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    const year = parts[0];
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);
    return `${day}-${month}-${year}`;
  }

  function formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem < 10 ? "0" : ""}${rem}`;
  }

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  /* Application state */
  const state = {
    view: "coming-soon",
    search: "",
    pageIndex: 0,
    selectedMovie: catalog[0] || FALLBACK_MOVIES[0],
    trailer: {
      playing: false,
      muted: false,
      elapsed: 0,
      intervalId: null,
      audioCtx: null
    }
  };

  /* DOM References */
  const el = {
    body: document.body,
    navComingSoon: document.getElementById("nav-coming-soon"),
    profileLink: document.getElementById("profile-link"),
    mobileProfileLink: document.getElementById("mobile-profile-link"),
    hamburgerBtn: document.getElementById("hamburger-btn"),
    mobileMenu: document.getElementById("mobile-menu"),
    mobileComingSoonLink: document.getElementById("mobile-coming-soon-link"),
    searchForm: document.getElementById("search-form"),
    searchInput: document.getElementById("movie-search"),
    mobileSearchInput: document.getElementById("mobile-search-input"),
    searchClear: document.getElementById("search-clear"),
    resetSearchBtn: document.getElementById("reset-search-btn"),
    posterGrid: document.getElementById("coming-soon-grid"),
    carouselNextBtn: document.getElementById("carousel-next-btn"),
    searchEmpty: document.getElementById("search-empty"),

    detailsPoster: document.getElementById("details-poster"),
    detailsTitle: document.getElementById("details-movie-title"),
    detailsRating: document.getElementById("details-rating-value"),
    detailsGenre: document.getElementById("details-genre"),
    detailsDuration: document.getElementById("details-duration"),
    detailsRelease: document.getElementById("details-release"),
    detailsOverview: document.getElementById("details-overview"),
    watchTrailerBtn: document.getElementById("watch-trailer-btn"),
    bookTicketsBtn: document.getElementById("book-tickets-btn"),

    trailerMovieTitle: document.getElementById("trailer-movie-title"),
    trailerPlayer: document.getElementById("trailer-player"),
    trailerBackdrop: document.getElementById("trailer-backdrop"),
    trailerReelBadge: document.getElementById("trailer-reel-badge"),
    trailerReelCaption: document.getElementById("trailer-reel-caption"),
    trailerCenterPlay: document.getElementById("trailer-center-play"),
    trailerToggleBtn: document.getElementById("trailer-toggle-btn"),
    trailerProgress: document.getElementById("trailer-progress"),
    trailerProgressFill: document.getElementById("trailer-progress-fill"),
    trailerProgressThumb: document.getElementById("trailer-progress-thumb"),
    trailerTime: document.getElementById("trailer-time"),
    trailerMuteBtn: document.getElementById("trailer-mute-btn"),
    trailerYoutubeLink: document.getElementById("trailer-youtube-link"),
    trailerFullscreenBtn: document.getElementById("trailer-fullscreen-btn"),
    backToDetailsBtn: document.getElementById("back-to-details-btn"),

    aboutUsBtn: document.getElementById("about-us-btn"),
    aboutDialog: document.getElementById("about-dialog"),
    aboutCloseBtn: document.getElementById("about-close-btn")
  };

  /* ---------- Profile Link Check ---------- */
  function syncProfileLink() {
    let loggedIn = false;
    try {
      loggedIn = Boolean(localStorage.getItem(CURRENT_USER_KEY));
    } catch {
      loggedIn = false;
    }
    const target = loggedIn ? "profile.html" : "login.html";
    if (el.profileLink) el.profileLink.href = target;
    if (el.mobileProfileLink) {
      el.mobileProfileLink.href = target;
      el.mobileProfileLink.textContent = loggedIn ? "My Profile" : "Login / Sign Up";
    }
  }

  /* ---------- View Switching (Desktop 3-View Mode + Mobile Scroll) ---------- */
  function isMobileLayout() {
    return window.matchMedia("(max-width: 768px)").matches;
  }

  function setView(viewName, movie, pushHash = true) {
    if (movie) {
      state.selectedMovie = movie;
      renderDetails(movie);
      renderTrailerMeta(movie);
    }

    if (viewName !== "trailer") {
      pauseTrailer();
    }

    state.view = viewName;
    el.body.setAttribute("data-view", viewName);

    if (pushHash) {
      const slug = state.selectedMovie ? state.selectedMovie.id : "";
      const nextHash = viewName === "coming-soon"
        ? "#coming-soon"
        : `#${viewName}/${encodeURIComponent(slug)}`;
      if (window.location.hash !== nextHash) {
        history.pushState({ view: viewName, movieId: slug }, "", nextHash);
      }
    }

    if (!isMobileLayout()) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  /* ---------- Filtering & 4-Card Carousel ---------- */
  function getFilteredMovies() {
    const query = state.search.trim().toLowerCase();
    if (!query) return catalog;
    return catalog.filter((m) =>
      m.title.toLowerCase().includes(query) ||
      m.genres.some((g) => g.toLowerCase().includes(query))
    );
  }

  function renderPosterRow() {
    const filtered = getFilteredMovies();
    const total = filtered.length;

    el.searchClear.hidden = state.search.length === 0;
    el.searchEmpty.hidden = total > 0;
    el.posterGrid.hidden = total === 0;

    if (total === 0) {
      el.carouselNextBtn.hidden = true;
      el.posterGrid.innerHTML = "";
      return;
    }

    const visibleCount = Math.min(4, total);
    const start = state.pageIndex % total;
    const cards = [];

    for (let i = 0; i < visibleCount; i += 1) {
      cards.push(filtered[(start + i) % total]);
    }

    el.carouselNextBtn.hidden = total <= 4;

    el.posterGrid.innerHTML = cards.map((movie) => {
      const isSelected = state.selectedMovie && state.selectedMovie.id === movie.id;
      return `
        <button
          type="button"
          class="poster-card${isSelected ? " is-selected" : ""}"
          data-movie-id="${escapeHTML(movie.id)}"
          role="listitem"
          aria-label="View details for ${escapeHTML(movie.title)}"
        >
          <div class="poster-card__frame">
            <img src="${movie.poster}" alt="${escapeHTML(movie.title)} poster" loading="lazy">
          </div>
          <span class="poster-card__title">${escapeHTML(movie.title)}</span>
        </button>
      `;
    }).join("");
  }

  /* ---------- Render Movie Details ---------- */
  function renderDetails(movie) {
    if (!movie) return;
    el.detailsPoster.src = movie.poster;
    el.detailsPoster.alt = `${movie.title} poster`;
    el.detailsTitle.textContent = movie.title;
    el.detailsRating.textContent = `${movie.displayRating.toFixed(1)}/10`;
    el.detailsGenre.textContent = movie.genres.slice(0, 2).join(", ");
    el.detailsDuration.textContent = formatDuration(movie.runtime);
    el.detailsRelease.textContent = formatReleaseDate(movie.releaseDate);
    el.detailsOverview.textContent = movie.overview;
    el.bookTicketsBtn.href = `select-cinema.html?movie=${encodeURIComponent(movie.id)}`;
  }

  /* ---------- Render & Control Interactive Trailer Player ---------- */
  function getTrailerScenes(movie) {
    return [
      { badge: "CINEVERSE EXCLUSIVE", text: `Coming ${formatReleaseDate(movie.releaseDate)}` },
      { badge: movie.genres.slice(0, 2).join(" • ").toUpperCase(), text: movie.title },
      { badge: "SYNOPSIS PREVIEW", text: movie.overview.split(".")[0] + "." },
      { badge: "EXPERIENCE IT IN IMAX", text: `${movie.title} — Book Tickets Soon` }
    ];
  }

  function renderTrailerMeta(movie) {
    if (!movie) return;
    resetTrailer();
    el.trailerMovieTitle.textContent = movie.title;
    el.trailerBackdrop.src = movie.backdrop || movie.poster;
    el.trailerBackdrop.alt = `${movie.title} trailer preview`;
    el.trailerYoutubeLink.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(movie.title + " official trailer")}`;
    updateTrailerUI();
  }

  function playAmbientCue() {
    if (state.trailer.muted) return;
    try {
      const AudioContextRef = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextRef) return;
      if (!state.trailer.audioCtx) {
        state.trailer.audioCtx = new AudioContextRef();
      }
      const ctx = state.trailer.audioCtx;
      if (ctx.state === "suspended") ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(110, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.9);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.95);
    } catch {
      /* Audio playback optional if blocked by browser policy */
    }
  }

  function updateTrailerUI() {
    const pct = Math.min(100, (state.trailer.elapsed / TRAILER_DURATION) * 100);
    el.trailerProgressFill.style.width = `${pct}%`;
    el.trailerProgressThumb.style.left = `${pct}%`;
    el.trailerProgress.setAttribute("aria-valuenow", String(Math.round(pct)));
    el.trailerTime.textContent = `${formatTime(state.trailer.elapsed)} / ${formatTime(TRAILER_DURATION)}`;

    const scenes = getTrailerScenes(state.selectedMovie);
    const sceneIdx = Math.min(
      scenes.length - 1,
      Math.floor((state.trailer.elapsed / TRAILER_DURATION) * scenes.length)
    );
    el.trailerReelBadge.textContent = scenes[sceneIdx].badge;
    el.trailerReelCaption.textContent = scenes[sceneIdx].text;
  }

  function playTrailer() {
    if (state.trailer.playing) return;
    if (state.trailer.elapsed >= TRAILER_DURATION) {
      state.trailer.elapsed = 0;
    }
    state.trailer.playing = true;
    el.trailerPlayer.classList.add("is-playing");
    playAmbientCue();
    updateTrailerUI();

    state.trailer.intervalId = window.setInterval(() => {
      state.trailer.elapsed += 0.25;
      if (state.trailer.elapsed >= TRAILER_DURATION) {
        state.trailer.elapsed = TRAILER_DURATION;
        updateTrailerUI();
        pauseTrailer();
      } else {
        updateTrailerUI();
      }
    }, 250);
  }

  function pauseTrailer() {
    state.trailer.playing = false;
    el.trailerPlayer.classList.remove("is-playing");
    if (state.trailer.intervalId) {
      clearInterval(state.trailer.intervalId);
      state.trailer.intervalId = null;
    }
  }

  function resetTrailer() {
    pauseTrailer();
    state.trailer.elapsed = 0;
    updateTrailerUI();
  }

  function toggleTrailerPlayback() {
    if (state.trailer.playing) {
      pauseTrailer();
    } else {
      playTrailer();
    }
  }

  function seekTrailer(clientX) {
    const rect = el.trailerProgress.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    state.trailer.elapsed = ratio * TRAILER_DURATION;
    updateTrailerUI();
  }

  /* ---------- Booking State Persistence ---------- */
  function saveSelectedMovieForBooking(movie) {
    try {
      const existing = JSON.parse(localStorage.getItem(BOOKING_STORAGE_KEY) || "{}");
      const next = Object.assign({}, existing, {
        movieId: movie.id,
        movieTitle: movie.title,
        updatedAt: new Date().toISOString()
      });
      localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(next));
      localStorage.setItem(SELECTED_MOVIE_KEY, movie.title);
    } catch {
      /* Safe fallback if storage is disabled */
    }
  }

  /* ---------- Event Listeners ---------- */
  function bindEvents() {
    /* Mobile menu toggle */
    el.hamburgerBtn.addEventListener("click", () => {
      const open = el.hamburgerBtn.getAttribute("aria-expanded") === "true";
      el.hamburgerBtn.setAttribute("aria-expanded", String(!open));
      el.mobileMenu.hidden = open;
    });

    /* Coming Soon nav button returns to the grid view on desktop */
    el.navComingSoon.addEventListener("click", () => {
      setView("coming-soon");
    });

    el.mobileComingSoonLink.addEventListener("click", () => {
      el.hamburgerBtn.setAttribute("aria-expanded", "false");
      el.mobileMenu.hidden = true;
    });

    /* Search inputs (sync desktop & mobile) */
    function handleSearch(value) {
      state.search = value;
      state.pageIndex = 0;
      el.searchInput.value = value;
      el.mobileSearchInput.value = value;
      renderPosterRow();
    }

    el.searchForm.addEventListener("submit", (e) => e.preventDefault());
    el.searchInput.addEventListener("input", (e) => handleSearch(e.target.value));
    el.mobileSearchInput.addEventListener("input", (e) => handleSearch(e.target.value));
    el.searchClear.addEventListener("click", () => {
      handleSearch("");
      el.searchInput.focus();
    });
    el.resetSearchBtn.addEventListener("click", () => {
      handleSearch("");
      el.searchInput.focus();
    });

    /* Circular right-arrow button advances the 4-card carousel */
    el.carouselNextBtn.addEventListener("click", () => {
      const filtered = getFilteredMovies();
      if (filtered.length <= 4) return;
      state.pageIndex = (state.pageIndex + 4) % filtered.length;
      renderPosterRow();
    });

    /* Clicking any movie poster card selects it & opens Details view */
    el.posterGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-movie-id]");
      if (!card) return;
      const movie = catalog.find((m) => m.id === card.dataset.movieId);
      if (!movie) return;

      if (isMobileLayout()) {
        state.selectedMovie = movie;
        renderDetails(movie);
        renderTrailerMeta(movie);
        renderPosterRow();
        document.getElementById("movie-details-section").scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        setView("details", movie);
      }
    });

    /* Watch Trailer & Back to Details transitions */
    el.watchTrailerBtn.addEventListener("click", () => {
      setView("trailer", state.selectedMovie);
    });

    el.backToDetailsBtn.addEventListener("click", () => {
      setView("details", state.selectedMovie);
    });

    /* Book Tickets saves movie selection for the booking pages */
    el.bookTicketsBtn.addEventListener("click", () => {
      saveSelectedMovieForBooking(state.selectedMovie);
    });

    /* Trailer player controls */
    el.trailerCenterPlay.addEventListener("click", toggleTrailerPlayback);
    el.trailerToggleBtn.addEventListener("click", toggleTrailerPlayback);
    document.getElementById("trailer-stage").addEventListener("click", toggleTrailerPlayback);

    el.trailerProgress.addEventListener("click", (e) => seekTrailer(e.clientX));
    el.trailerProgress.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        state.trailer.elapsed = Math.min(TRAILER_DURATION, state.trailer.elapsed + 2);
        updateTrailerUI();
      } else if (e.key === "ArrowLeft") {
        state.trailer.elapsed = Math.max(0, state.trailer.elapsed - 2);
        updateTrailerUI();
      }
    });

    el.trailerMuteBtn.addEventListener("click", () => {
      state.trailer.muted = !state.trailer.muted;
      el.trailerPlayer.classList.toggle("is-muted", state.trailer.muted);
    });

    el.trailerFullscreenBtn.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        el.trailerPlayer.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    /* About Us modal */
    el.aboutUsBtn.addEventListener("click", () => {
      if (typeof el.aboutDialog.showModal === "function") {
        el.aboutDialog.showModal();
      }
    });
    el.aboutCloseBtn.addEventListener("click", () => el.aboutDialog.close());
    el.aboutDialog.addEventListener("click", (e) => {
      if (e.target === el.aboutDialog) el.aboutDialog.close();
    });

    /* Browser back/forward hash navigation */
    window.addEventListener("hashchange", applyRouteFromUrl);
  }

  /* ---------- URL Route / Query Parameter Initialization ---------- */
  function applyRouteFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const paramMovieId = params.get("movie");
    const hash = window.location.hash.replace(/^#/, "");

    if (hash.startsWith("details/") || hash.startsWith("trailer/")) {
      const [view, encodedId] = hash.split("/");
      const movieId = decodeURIComponent(encodedId || "");
      const found = catalog.find((m) => m.id === movieId) || state.selectedMovie;
      setView(view, found, false);
      return;
    }

    if (paramMovieId) {
      const found = catalog.find((m) => m.id === paramMovieId);
      if (found) {
        setView("details", found, false);
        return;
      }
    }

    setView("coming-soon", state.selectedMovie, false);
  }

  /* ---------- Initialize ---------- */
  function init() {
    syncProfileLink();
    renderDetails(state.selectedMovie);
    renderTrailerMeta(state.selectedMovie);
    renderPosterRow();
    bindEvents();
    applyRouteFromUrl();
  }

  document.addEventListener("DOMContentLoaded", init);
})();

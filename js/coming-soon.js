/* ==========================================================================
   CineVerse — Coming Soon, Movie Details & Trailer Interactivity
   --------------------------------------------------------------------------
   Manages:
   1. Upcoming movies dataset (merged with js/movie-data.js) & YouTube trailer map
   2. 4-card Coming Soon carousel + live search filtering
   3. Desktop 3-view navigation (coming-soon -> details -> trailer) + URL hash
   4. Mobile Vertical layout synchronization
   5. Official YouTube IFrame Player + HTML5 <video> + Visual Preview fallback
   6. Comprehensive unplayable-video error detection & recovery UI
   7. Booking state persistence in localStorage before navigating to booking
   ========================================================================== */

(function () {
  "use strict";

  const BOOKING_STORAGE_KEY = "cineverse_booking_state";
  const SELECTED_MOVIE_KEY = "cineverse_selected_movie";
  const CURRENT_USER_KEY = "cineverse_current_user";
  const PREVIEW_DURATION = 24; // seconds for visual preview fallback
  const YOUTUBE_API_TIMEOUT_MS = 8000;
  const YOUTUBE_PLAYER_TIMEOUT_MS = 9000;

  /* Coming Soon display order */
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

  /* Official YouTube trailers mapped to each Coming Soon title */
  const TRAILER_VIDEOS = {
    "avengers-doomsday": {
      youtubeId: "Wb8Tq_HD4E8",
      youtubeUrl: "https://www.youtube.com/watch?v=Wb8Tq_HD4E8"
    },
    "dune-part-three": {
      youtubeId: "uJqaGLmZpGo",
      youtubeUrl: "https://www.youtube.com/watch?v=uJqaGLmZpGo"
    },
    "the-angry-birds-movie-3": {
      youtubeId: "a9DB_aUMzME",
      youtubeUrl: "https://www.youtube.com/watch?v=a9DB_aUMzME"
    },
    "project-hail-mary": {
      youtubeId: "zhApeaHMvfs",
      youtubeUrl: "https://www.youtube.com/watch?v=zhApeaHMvfs"
    },
    "violent-night-2": {
      youtubeId: "FmM2giDwLAE",
      youtubeUrl: "https://www.youtube.com/watch?v=FmM2giDwLAE"
    },
    "the-gallerist": {
      youtubeId: "2ZW9QDB_PHA",
      youtubeUrl: "https://www.youtube.com/watch?v=2ZW9QDB_PHA"
    },
    "avatar-fire-and-ash": {
      youtubeId: "nb_fFj_0rq8",
      youtubeUrl: "https://www.youtube.com/watch?v=nb_fFj_0rq8"
    },
    "wicked-for-good": {
      youtubeId: "vt98AlBDI9Y",
      youtubeUrl: "https://www.youtube.com/watch?v=vt98AlBDI9Y"
    }
  };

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

    return ordered.map((movie) => {
      const trailer = TRAILER_VIDEOS[movie.id] || {};
      return {
        ...movie,
        trailerYoutubeId: movie.trailerYoutubeId || trailer.youtubeId || "",
        trailerYoutubeUrl: movie.trailerYoutubeUrl || trailer.youtubeUrl || "",
        trailerSrc: movie.trailerSrc || trailer.src || "",
        displayRating: movie.rating !== null && movie.rating !== undefined
          ? movie.rating
          : (ANTICIPATED_RATINGS[movie.id] || 8.5)
      };
    });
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
    const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem < 10 ? "0" : ""}${rem}`;
  }

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function getYoutubeWatchUrl(movie) {
    if (movie && movie.trailerYoutubeUrl) return movie.trailerYoutubeUrl;
    if (movie && movie.trailerYoutubeId) {
      return `https://www.youtube.com/watch?v=${encodeURIComponent(movie.trailerYoutubeId)}`;
    }
    const title = movie ? movie.title : "movie";
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(title + " official trailer")}`;
  }

  /* Application state */
  const state = {
    view: "coming-soon",
    search: "",
    pageIndex: 0,
    selectedMovie: catalog[0] || FALLBACK_MOVIES[0],
    trailer: {
      mode: "idle", // "idle" | "youtube" | "video" | "canvas-reel" | "preview"
      playing: false,
      muted: false,
      elapsed: 0,
      duration: PREVIEW_DURATION,
      intervalId: null,
      watchdogId: null,
      ytPlayer: null,
      ytReady: false,
      canvasStream: null,
      canvasRafId: null,
      canvasDrawFn: null,
      audioCtx: null,
      loadToken: 0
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
    carouselPrevBtn: document.getElementById("carousel-prev-btn"),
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
    trailerVideo: document.getElementById("trailer-video"),
    trailerYtContainer: document.getElementById("trailer-yt-container"),
    trailerLoading: document.getElementById("trailer-loading"),
    trailerStage: document.getElementById("trailer-stage"),
    trailerBackdrop: document.getElementById("trailer-backdrop"),
    trailerSlatePoster: document.getElementById("trailer-slate-poster"),
    trailerSlateTag: document.getElementById("trailer-slate-tag"),
    trailerSlateTitle: document.getElementById("trailer-slate-title"),
    trailerSlateSub: document.getElementById("trailer-slate-sub"),
    trailerReelBadge: document.getElementById("trailer-reel-badge"),
    trailerReelCaption: document.getElementById("trailer-reel-caption"),
    trailerError: document.getElementById("trailer-error"),
    trailerErrorTitle: document.getElementById("trailer-error-title"),
    trailerErrorMessage: document.getElementById("trailer-error-message"),
    trailerRetryBtn: document.getElementById("trailer-retry-btn"),
    trailerFallbackBtn: document.getElementById("trailer-fallback-btn"),
    trailerErrorYt: document.getElementById("trailer-error-yt"),
    trailerErrorDismiss: document.getElementById("trailer-error-dismiss"),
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
    const target = loggedIn ? "pages/profile.html" : "pages/login.html";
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
      el.carouselPrevBtn.hidden = true;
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

    const hideNav = total <= 4;
    el.carouselPrevBtn.hidden = hideNav;
    el.carouselNextBtn.hidden = hideNav;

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
    el.bookTicketsBtn.href = `pages/select-cinema.html?movie=${encodeURIComponent(movie.id)}`;
  }

  /* ---------- YouTube IFrame API Loader ---------- */
  let ytApiPromise = null;

  function loadYouTubeApi() {
    if (window.YT && typeof window.YT.Player === "function") {
      return Promise.resolve(window.YT);
    }
    if (ytApiPromise) return ytApiPromise;

    ytApiPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
      const previousCallback = window.onYouTubeIframeAPIReady;
      let settled = false;

      const timeoutId = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        ytApiPromise = null;
        reject(new Error("YouTube player script timed out. Check your internet connection."));
      }, YOUTUBE_API_TIMEOUT_MS);

      function finishResolve() {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        resolve(window.YT);
      }

      function finishReject(message) {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        ytApiPromise = null;
        reject(new Error(message));
      }

      window.onYouTubeIframeAPIReady = function () {
        if (typeof previousCallback === "function") {
          try {
            previousCallback();
          } catch {
            /* Ignore errors from unrelated listeners */
          }
        }
        finishResolve();
      };

      if (!existingScript) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        script.onerror = () => finishReject("Could not load the YouTube player API. You may be offline or YouTube is blocked.");
        document.head.appendChild(script);
      }
    });

    return ytApiPromise;
  }

  function describeYouTubeError(code) {
    switch (code) {
      case 2:
        return "The trailer link contains an invalid video parameter.";
      case 5:
        return "Your browser could not play this YouTube HTML5 video stream.";
      case 100:
        return "This trailer video was removed or marked private on YouTube.";
      case 101:
      case 150:
        return "The video owner has disabled embedded playback outside YouTube for this trailer.";
      case 153:
        return "YouTube blocked embedded playback from this page origin (Error 153). Serve the site over http://localhost or open the trailer directly on YouTube.";
      default:
        return `YouTube reported a playback error (code ${code || "unknown"}).`;
    }
  }

  function describeMediaError(mediaError) {
    if (!mediaError) return "The trailer video could not be decoded or loaded.";
    switch (mediaError.code) {
      case MediaError.MEDIA_ERR_ABORTED:
        return "Trailer playback was aborted before loading finished.";
      case MediaError.MEDIA_ERR_NETWORK:
        return "A network error interrupted downloading the trailer video.";
      case MediaError.MEDIA_ERR_DECODE:
        return "The trailer video format is corrupted or unsupported by your browser.";
      case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
        return "The trailer video source could not be found or its format is unsupported.";
      default:
        return "The trailer video is unplayable in this browser.";
    }
  }

  /* ---------- Trailer UI & Teardown Helpers ---------- */
  function getTrailerScenes(movie) {
    return [
      { badge: "CINEVERSE EXCLUSIVE", text: `Coming ${formatReleaseDate(movie.releaseDate)}` },
      { badge: movie.genres.slice(0, 2).join(" • ").toUpperCase(), text: movie.title },
      { badge: "SYNOPSIS PREVIEW", text: movie.overview.split(".")[0] + "." },
      { badge: "EXPERIENCE IT IN IMAX", text: `${movie.title} — Book Tickets Soon` }
    ];
  }

  function stopProgressTimer() {
    if (state.trailer.intervalId) {
      clearInterval(state.trailer.intervalId);
      state.trailer.intervalId = null;
    }
  }

  function stopWatchdog() {
    if (state.trailer.watchdogId) {
      clearTimeout(state.trailer.watchdogId);
      state.trailer.watchdogId = null;
    }
  }

  function setTrailerLoading(isLoading) {
    el.trailerLoading.hidden = !isLoading;
    el.trailerPlayer.classList.toggle("is-loading", isLoading);
  }

  function hideTrailerError() {
    el.trailerError.hidden = true;
    el.trailerPlayer.classList.remove("has-error", "is-fallback-active");
  }

  function stopCanvasStream() {
    if (state.trailer.canvasRafId) {
      cancelAnimationFrame(state.trailer.canvasRafId);
      state.trailer.canvasRafId = null;
    }
    state.trailer.canvasDrawFn = null;
    if (state.trailer.canvasStream) {
      state.trailer.canvasStream.getTracks().forEach((track) => track.stop());
      state.trailer.canvasStream = null;
    }
    if (el.trailerVideo.srcObject) {
      el.trailerVideo.srcObject = null;
    }
  }

  function destroyYouTubePlayer() {
    if (state.trailer.ytPlayer) {
      try {
        state.trailer.ytPlayer.destroy();
      } catch {
        /* Ignore cleanup errors if iframe was detached */
      }
      state.trailer.ytPlayer = null;
    }
    state.trailer.ytReady = false;
    el.trailerYtContainer.innerHTML = "";
    el.trailerYtContainer.hidden = true;
    el.trailerPlayer.classList.remove("has-youtube");
  }

  function destroyNativeVideo() {
    stopCanvasStream();
    el.trailerVideo.pause();
    el.trailerVideo.removeAttribute("src");
    el.trailerVideo.load();
    el.trailerVideo.hidden = true;
    el.trailerPlayer.classList.remove("has-native-video");
  }

  function showTrailerError(title, message, autoPlayFallback = true) {
    state.trailer.loadToken += 1;
    stopProgressTimer();
    stopWatchdog();
    setTrailerLoading(false);
    destroyYouTubePlayer();
    destroyNativeVideo();

    state.trailer.mode = "idle";
    state.trailer.playing = false;
    el.trailerPlayer.classList.remove("is-playing");
    el.trailerPlayer.classList.add("has-error");

    el.trailerErrorTitle.textContent = title || "Trailer Video Unplayable";
    el.trailerErrorMessage.textContent = message || "We could not play this trailer video.";
    el.trailerErrorYt.href = getYoutubeWatchUrl(state.selectedMovie);
    el.trailerError.hidden = false;

    if (autoPlayFallback) {
      el.trailerPlayer.classList.add("is-fallback-active");
      playTrailerReel(true);
    } else {
      el.trailerPlayer.classList.remove("is-fallback-active");
    }
  }

  function renderTrailerMeta(movie) {
    if (!movie) return;
    resetTrailer();

    const ytUrl = getYoutubeWatchUrl(movie);
    el.trailerMovieTitle.textContent = movie.title;
    el.trailerBackdrop.src = movie.backdrop || movie.poster;
    el.trailerBackdrop.alt = `${movie.title} trailer preview`;
    el.trailerSlatePoster.src = movie.poster;
    el.trailerSlateTag.textContent = movie.status === "coming-soon" ? "COMING SOON" : "OFFICIAL TRAILER";
    el.trailerSlateTitle.textContent = movie.title;
    el.trailerSlateSub.textContent = movie.genres.slice(0, 2).join(" • ");
    el.trailerYoutubeLink.href = ytUrl;
    el.trailerErrorYt.href = ytUrl;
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
    const hasKnownDuration = state.trailer.duration > 0;
    const duration = hasKnownDuration ? state.trailer.duration : PREVIEW_DURATION;
    const elapsed = Math.min(duration, Math.max(0, state.trailer.elapsed));
    const pct = (state.trailer.mode === "youtube" && !hasKnownDuration)
      ? 0
      : Math.min(100, (elapsed / duration) * 100);

    el.trailerProgressFill.style.width = `${pct}%`;
    el.trailerProgressThumb.style.left = `${pct}%`;
    el.trailerProgress.setAttribute("aria-valuenow", String(Math.round(pct)));
    el.trailerTime.textContent = (state.trailer.mode === "youtube" && !hasKnownDuration)
      ? `${formatTime(elapsed)} / --:--`
      : `${formatTime(elapsed)} / ${formatTime(duration)}`;

    const scenes = getTrailerScenes(state.selectedMovie);
    const sceneIdx = Math.min(
      scenes.length - 1,
      Math.floor((elapsed / duration) * scenes.length)
    );
    el.trailerPlayer.setAttribute("data-scene", String(sceneIdx));
    el.trailerReelBadge.textContent = scenes[sceneIdx].badge;
    el.trailerReelCaption.textContent = scenes[sceneIdx].text;
  }

  /* ---------- Playback Modes (YouTube / HTML5 Video / Visual Preview) ---------- */
  function startYouTubeProgressSync(token) {
    stopProgressTimer();
    state.trailer.intervalId = window.setInterval(() => {
      if (token !== state.trailer.loadToken || !state.trailer.ytPlayer) {
        stopProgressTimer();
        return;
      }
      try {
        const current = state.trailer.ytPlayer.getCurrentTime();
        const total = state.trailer.ytPlayer.getDuration();
        if (Number.isFinite(total) && total > 0) {
          state.trailer.duration = total;
        }
        if (Number.isFinite(current)) {
          state.trailer.elapsed = current;
        }
        updateTrailerUI();
      } catch {
        /* Ignore transient API reads during player teardown */
      }
    }, 250);
  }

  function playYouTubeTrailer(movie, forceAttempt = false) {
    const token = ++state.trailer.loadToken;
    hideTrailerError();
    destroyNativeVideo();
    destroyYouTubePlayer();
    stopProgressTimer();

    if (!movie || !movie.trailerYoutubeId) {
      showTrailerError(
        "Trailer Video Unavailable",
        "No YouTube trailer link is configured for this movie."
      );
      return;
    }

    if (navigator.onLine === false) {
      showTrailerError(
        "No Internet Connection",
        "You appear to be offline. Connect to the internet to stream the YouTube trailer, or play the built-in Visual Preview below."
      );
      return;
    }

    if (window.location.protocol === "file:" && !forceAttempt) {
      showTrailerError(
        "Local File Origin Blocked by YouTube",
        "YouTube embeds are blocked when opened directly via file:// (Error 153). Serve the project with a local server (e.g., python -m http.server), click Retry, or watch directly on YouTube."
      );
      return;
    }

    state.trailer.mode = "youtube";
    state.trailer.playing = false;
    state.trailer.ytReady = false;
    state.trailer.elapsed = 0;
    state.trailer.duration = 0;
    setTrailerLoading(true);
    updateTrailerUI();

    stopWatchdog();
    state.trailer.watchdogId = window.setTimeout(() => {
      if (token !== state.trailer.loadToken || state.trailer.ytReady) return;
      showTrailerError(
        "Trailer Timed Out",
        "The YouTube trailer took too long to respond. Check your connection, retry, or open the trailer on YouTube."
      );
    }, YOUTUBE_PLAYER_TIMEOUT_MS);

    loadYouTubeApi()
      .then((YT) => {
        if (token !== state.trailer.loadToken) return;

        const mount = document.createElement("div");
        mount.id = `yt-frame-${token}`;
        el.trailerYtContainer.innerHTML = "";
        el.trailerYtContainer.appendChild(mount);
        el.trailerYtContainer.hidden = false;
        el.trailerPlayer.classList.add("has-youtube");

        const playerVars = {
          autoplay: 1,
          controls: 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          iv_load_policy: 3,
          enablejsapi: 1
        };
        if (window.location.origin && window.location.origin !== "null") {
          playerVars.origin = window.location.origin;
        }

        state.trailer.ytPlayer = new YT.Player(mount, {
          width: "100%",
          height: "100%",
          videoId: movie.trailerYoutubeId,
          playerVars,
          events: {
            onReady: (event) => {
              if (token !== state.trailer.loadToken) return;
              stopWatchdog();
              state.trailer.ytReady = true;
              setTrailerLoading(false);

              try {
                const iframe = event.target.getIframe && event.target.getIframe();
                if (iframe) {
                  iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
                  iframe.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");
                }
              } catch {
                /* Ignore if iframe attributes cannot be adjusted */
              }

              const dur = event.target.getDuration();
              if (Number.isFinite(dur) && dur > 0) {
                state.trailer.duration = dur;
              }
              if (state.trailer.muted) {
                event.target.mute();
              } else {
                event.target.unMute();
              }
              event.target.playVideo();
              updateTrailerUI();
            },
            onStateChange: (event) => {
              if (token !== state.trailer.loadToken) return;
              const YTState = window.YT && window.YT.PlayerState;
              if (!YTState) return;

              if (event.data === YTState.PLAYING) {
                setTrailerLoading(false);
                state.trailer.playing = true;
                el.trailerPlayer.classList.add("is-playing");
                const dur = event.target.getDuration();
                if (Number.isFinite(dur) && dur > 0) {
                  state.trailer.duration = dur;
                }
                startYouTubeProgressSync(token);
              } else if (event.data === YTState.PAUSED) {
                setTrailerLoading(false);
                state.trailer.playing = false;
                el.trailerPlayer.classList.remove("is-playing");
                stopProgressTimer();
              } else if (event.data === YTState.BUFFERING) {
                setTrailerLoading(true);
              } else if (event.data === YTState.ENDED) {
                setTrailerLoading(false);
                state.trailer.playing = false;
                el.trailerPlayer.classList.remove("is-playing");
                stopProgressTimer();
                if (state.trailer.duration > 0) {
                  state.trailer.elapsed = state.trailer.duration;
                  updateTrailerUI();
                }
              } else if (event.data === YTState.CUED) {
                setTrailerLoading(false);
              }
            },
            onError: (event) => {
              if (token !== state.trailer.loadToken) return;
              showTrailerError("Trailer Video Unplayable", describeYouTubeError(event.data));
            }
          }
        });
      })
      .catch((err) => {
        if (token !== state.trailer.loadToken) return;
        showTrailerError(
          "YouTube Player Unavailable",
          err && err.message ? err.message : "Could not initialize the YouTube player."
        );
      });
  }

  function playNativeVideoTrailer(movie) {
    const token = ++state.trailer.loadToken;
    hideTrailerError();
    destroyYouTubePlayer();
    stopProgressTimer();

    state.trailer.mode = "video";
    state.trailer.playing = false;
    state.trailer.elapsed = 0;
    state.trailer.duration = 0;
    setTrailerLoading(true);

    el.trailerVideo.src = movie.trailerSrc;
    el.trailerVideo.muted = state.trailer.muted;
    el.trailerVideo.hidden = false;
    el.trailerPlayer.classList.add("has-native-video");

    const playPromise = el.trailerVideo.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch((err) => {
        if (token !== state.trailer.loadToken) return;
        showTrailerError(
          "Trailer Video Unplayable",
          err && err.message ? err.message : "Unable to play this trailer video."
        );
      });
    }
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text || "").split(/\s+/);
    let line = "";
    let lineCount = 0;

    for (let i = 0; i < words.length; i += 1) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, y + lineCount * lineHeight);
        line = words[i];
        lineCount += 1;
        if (lineCount >= maxLines) return;
      } else {
        line = testLine;
      }
    }
    if (line && lineCount < maxLines) {
      ctx.fillText(line, x, y + lineCount * lineHeight);
    }
  }

  function renderCanvasReelFrame(ctx, w, h, movie, elapsed, duration, backdropImg, posterImg) {
    const progress = Math.min(1, Math.max(0, elapsed / duration));
    const sceneIdx = Math.min(3, Math.floor(progress * 4));

    ctx.fillStyle = "#040B16";
    ctx.fillRect(0, 0, w, h);

    if (backdropImg && backdropImg.complete && backdropImg.naturalWidth > 0) {
      const zoom = 1.04 + progress * 0.14;
      const panX = (progress - 0.5) * -36;
      const panY = Math.sin(progress * Math.PI) * -12;
      const imgAspect = backdropImg.naturalWidth / backdropImg.naturalHeight;
      const boxAspect = w / h;
      let drawW = w * zoom;
      let drawH = h * zoom;
      if (imgAspect > boxAspect) {
        drawW = drawH * imgAspect;
      } else {
        drawH = drawW / imgAspect;
      }
      ctx.save();
      ctx.globalAlpha = sceneIdx === 2 ? 0.36 : 0.62;
      ctx.drawImage(backdropImg, (w - drawW) / 2 + panX, (h - drawH) / 2 + panY, drawW, drawH);
      ctx.restore();
    }

    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, w * 0.65);
    grad.addColorStop(0, "rgba(7, 20, 38, 0.2)");
    grad.addColorStop(1, "rgba(4, 11, 22, 0.92)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    /* Subtle CineVerse cyan/blue sweep */
    const sweepX = ((elapsed % 5) / 5) * (w + 360) - 180;
    const sweepGrad = ctx.createLinearGradient(sweepX - 140, 0, sweepX + 140, h);
    sweepGrad.addColorStop(0, "rgba(40, 120, 255, 0)");
    sweepGrad.addColorStop(0.5, "rgba(0, 194, 209, 0.14)");
    sweepGrad.addColorStop(1, "rgba(40, 120, 255, 0)");
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(0, 0, w, h);

    /* Cinematic letterbox bars */
    const barH = 38;
    ctx.fillStyle = "rgba(4, 11, 22, 0.95)";
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);

    /* Content per scene */
    const scenes = getTrailerScenes(movie);
    const activeScene = scenes[sceneIdx];

    if ((sceneIdx === 0 || sceneIdx === 3) && posterImg && posterImg.complete && posterImg.naturalWidth > 0) {
      const pw = 148;
      const ph = 222;
      const px = 110;
      const py = (h - ph) / 2;

      ctx.save();
      ctx.shadowColor = "rgba(0, 194, 209, 0.45)";
      ctx.shadowBlur = 24;
      ctx.drawImage(posterImg, px, py, pw, ph);
      ctx.strokeStyle = "#00C2D1";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px, py, pw, ph);
      ctx.restore();

      const tx = px + pw + 38;
      ctx.fillStyle = "#00C2D1";
      ctx.font = "700 14px Poppins, Inter, sans-serif";
      ctx.fillText(activeScene.badge, tx, py + 44);

      ctx.fillStyle = "#F0F6FF";
      ctx.font = "700 34px Poppins, Inter, sans-serif";
      drawWrappedText(ctx, movie.title, tx, py + 92, w - tx - 70, 42, 2);

      ctx.fillStyle = "#A7B7CC";
      ctx.font = "500 18px Inter, sans-serif";
      ctx.fillText(
        `${movie.genres.slice(0, 2).join(" • ")}   |   ★ ${movie.displayRating.toFixed(1)}/10`,
        tx,
        py + 166
      );

      ctx.fillStyle = "#FFC531";
      ctx.font = "600 16px Poppins, sans-serif";
      ctx.fillText(
        sceneIdx === 0 ? `Release: ${formatReleaseDate(movie.releaseDate)}` : "Book Tickets on CineVerse",
        tx,
        py + 202
      );
    } else {
      ctx.fillStyle = "#00C2D1";
      ctx.font = "700 15px Poppins, Inter, sans-serif";
      ctx.fillText(activeScene.badge, 84, h * 0.42);

      ctx.fillStyle = "#F0F6FF";
      ctx.font = sceneIdx === 2 ? "600 26px Poppins, Inter, sans-serif" : "700 40px Poppins, Inter, sans-serif";
      drawWrappedText(ctx, activeScene.text, 84, h * 0.52, w - 168, sceneIdx === 2 ? 36 : 48, 4);
    }

    /* Bottom reel label above control bar */
    ctx.fillStyle = "rgba(167, 183, 204, 0.72)";
    ctx.font = "600 12px Inter, sans-serif";
    ctx.fillText("CINEVERSE TRAILER REEL", 84, h - barH - 22);
  }

  function startCanvasVideoReel(movie, keepErrorBanner = false) {
    const token = ++state.trailer.loadToken;
    if (!keepErrorBanner) {
      hideTrailerError();
    }
    stopWatchdog();
    setTrailerLoading(false);
    destroyYouTubePlayer();
    destroyNativeVideo();
    stopProgressTimer();

    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext("2d");

    const backdropImg = new Image();
    backdropImg.src = movie.backdrop || movie.poster;
    const posterImg = new Image();
    posterImg.src = movie.poster;

    let stream = null;
    try {
      stream = canvas.captureStream(30);
    } catch {
      return false;
    }

    if (!ctx || !stream) return false;

    state.trailer.mode = "canvas-reel";
    state.trailer.duration = PREVIEW_DURATION;
    if (state.trailer.elapsed >= PREVIEW_DURATION) {
      state.trailer.elapsed = 0;
    }
    state.trailer.canvasStream = stream;
    state.trailer.playing = true;

    const drawCurrent = () => {
      renderCanvasReelFrame(
        ctx,
        canvas.width,
        canvas.height,
        movie,
        state.trailer.elapsed,
        PREVIEW_DURATION,
        backdropImg,
        posterImg
      );
    };
    state.trailer.canvasDrawFn = drawCurrent;
    drawCurrent();

    el.trailerVideo.muted = true;
    el.trailerVideo.srcObject = stream;
    el.trailerVideo.hidden = false;
    el.trailerPlayer.classList.add("has-native-video", "is-playing");
    playAmbientCue();
    updateTrailerUI();

    el.trailerVideo.play().catch(() => {
      if (token !== state.trailer.loadToken) return;
      playVisualPreview(keepErrorBanner);
    });

    let lastTimestamp = performance.now();
    function tick(now) {
      if (token !== state.trailer.loadToken || state.trailer.mode !== "canvas-reel" || !state.trailer.playing) {
        return;
      }
      const dt = Math.min(0.1, (now - lastTimestamp) / 1000);
      lastTimestamp = now;
      state.trailer.elapsed += dt;

      if (state.trailer.elapsed >= PREVIEW_DURATION) {
        state.trailer.elapsed = PREVIEW_DURATION;
        drawCurrent();
        updateTrailerUI();
        pauseTrailer();
        return;
      }

      drawCurrent();
      updateTrailerUI();
      state.trailer.canvasRafId = requestAnimationFrame(tick);
    }

    state.trailer.canvasRafId = requestAnimationFrame(tick);
    return true;
  }

  function playVisualPreview(keepErrorBanner = false) {
    const token = ++state.trailer.loadToken;
    if (!keepErrorBanner) {
      hideTrailerError();
    }
    stopWatchdog();
    setTrailerLoading(false);
    destroyYouTubePlayer();
    destroyNativeVideo();
    stopProgressTimer();

    state.trailer.mode = "preview";
    state.trailer.duration = PREVIEW_DURATION;
    if (state.trailer.elapsed >= PREVIEW_DURATION) {
      state.trailer.elapsed = 0;
    }
    state.trailer.playing = true;
    el.trailerPlayer.classList.add("is-playing");
    playAmbientCue();
    updateTrailerUI();

    state.trailer.intervalId = window.setInterval(() => {
      if (token !== state.trailer.loadToken) {
        stopProgressTimer();
        return;
      }
      state.trailer.elapsed += 0.25;
      if (state.trailer.elapsed >= PREVIEW_DURATION) {
        state.trailer.elapsed = PREVIEW_DURATION;
        updateTrailerUI();
        pauseTrailer();
      } else {
        updateTrailerUI();
      }
    }, 250);
  }

  function playTrailerReel(keepErrorBanner = false) {
    const canCapture = (
      typeof HTMLCanvasElement !== "undefined" &&
      typeof HTMLCanvasElement.prototype.captureStream === "function" &&
      window.location.protocol !== "file:"
    );

    if (canCapture && startCanvasVideoReel(state.selectedMovie, keepErrorBanner)) {
      return;
    }
    playVisualPreview(keepErrorBanner);
  }

  function playTrailer(forceAttempt = false) {
    if (state.trailer.playing) return;
    const movie = state.selectedMovie;

    if (state.trailer.mode === "youtube" && state.trailer.ytPlayer && state.trailer.ytReady) {
      try {
        state.trailer.ytPlayer.playVideo();
        return;
      } catch {
        /* Fall through to re-initialize */
      }
    }

    if (state.trailer.mode === "video" && el.trailerVideo.src) {
      el.trailerVideo.play().catch(() => {
        showTrailerError("Trailer Video Unplayable", describeMediaError(el.trailerVideo.error));
      });
      return;
    }

    if (state.trailer.mode === "canvas-reel") {
      playTrailerReel(el.trailerPlayer.classList.contains("is-fallback-active"));
      return;
    }

    if (state.trailer.mode === "preview") {
      playVisualPreview(el.trailerPlayer.classList.contains("is-fallback-active"));
      return;
    }

    if (movie && movie.trailerSrc) {
      playNativeVideoTrailer(movie);
    } else if (movie && movie.trailerYoutubeId) {
      playYouTubeTrailer(movie, forceAttempt);
    } else {
      showTrailerError(
        "Trailer Video Unavailable",
        "No video trailer source was found for this movie. Try the Visual Preview or search on YouTube."
      );
    }
  }

  function pauseTrailer() {
    state.trailer.playing = false;
    el.trailerPlayer.classList.remove("is-playing");
    stopProgressTimer();

    if (state.trailer.mode === "youtube" && state.trailer.ytPlayer && state.trailer.ytReady) {
      try {
        state.trailer.ytPlayer.pauseVideo();
      } catch {
        /* Ignore pause errors if player was destroyed */
      }
    } else if (state.trailer.mode === "video") {
      el.trailerVideo.pause();
    } else if (state.trailer.mode === "canvas-reel") {
      if (state.trailer.canvasRafId) {
        cancelAnimationFrame(state.trailer.canvasRafId);
        state.trailer.canvasRafId = null;
      }
      el.trailerVideo.pause();
    }
  }

  function resetTrailer() {
    state.trailer.loadToken += 1;
    stopProgressTimer();
    stopWatchdog();
    setTrailerLoading(false);
    hideTrailerError();
    destroyYouTubePlayer();
    destroyNativeVideo();

    state.trailer.mode = "idle";
    state.trailer.playing = false;
    state.trailer.elapsed = 0;
    state.trailer.duration = PREVIEW_DURATION;
    el.trailerPlayer.classList.remove("is-playing");
    updateTrailerUI();
  }

  function toggleTrailerPlayback() {
    if (!el.trailerError.hidden && !el.trailerPlayer.classList.contains("is-fallback-active")) return;
    if (state.trailer.playing) {
      pauseTrailer();
    } else {
      playTrailer();
    }
  }

  function seekToSeconds(targetSeconds) {
    const duration = state.trailer.duration > 0 ? state.trailer.duration : PREVIEW_DURATION;
    const clamped = Math.min(duration, Math.max(0, targetSeconds));
    state.trailer.elapsed = clamped;

    if (state.trailer.mode === "youtube" && state.trailer.ytPlayer && state.trailer.ytReady) {
      try {
        state.trailer.ytPlayer.seekTo(clamped, true);
      } catch {
        /* Ignore seek errors */
      }
    } else if (state.trailer.mode === "video") {
      el.trailerVideo.currentTime = clamped;
    } else if (state.trailer.mode === "canvas-reel" && typeof state.trailer.canvasDrawFn === "function") {
      state.trailer.canvasDrawFn();
    }

    updateTrailerUI();
  }

  function seekTrailer(clientX) {
    const rect = el.trailerProgress.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const duration = state.trailer.duration > 0 ? state.trailer.duration : PREVIEW_DURATION;
    seekToSeconds(ratio * duration);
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

    /* Circular left/right arrow buttons page through the 4-card carousel */
    function stepCarousel(delta) {
      const filtered = getFilteredMovies();
      if (filtered.length <= 4) return;
      state.pageIndex = ((state.pageIndex + delta) % filtered.length + filtered.length) % filtered.length;
      renderPosterRow();
    }

    el.carouselPrevBtn.addEventListener("click", () => stepCarousel(-4));
    el.carouselNextBtn.addEventListener("click", () => stepCarousel(4));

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

    /* Native HTML5 <video> events */
    el.trailerVideo.addEventListener("loadedmetadata", () => {
      if (state.trailer.mode !== "video") return;
      setTrailerLoading(false);
      if (Number.isFinite(el.trailerVideo.duration) && el.trailerVideo.duration > 0) {
        state.trailer.duration = el.trailerVideo.duration;
      }
      updateTrailerUI();
    });

    el.trailerVideo.addEventListener("play", () => {
      if (state.trailer.mode !== "video") return;
      setTrailerLoading(false);
      state.trailer.playing = true;
      el.trailerPlayer.classList.add("is-playing");
    });

    el.trailerVideo.addEventListener("pause", () => {
      if (state.trailer.mode !== "video") return;
      state.trailer.playing = false;
      el.trailerPlayer.classList.remove("is-playing");
    });

    el.trailerVideo.addEventListener("timeupdate", () => {
      if (state.trailer.mode !== "video") return;
      state.trailer.elapsed = el.trailerVideo.currentTime || 0;
      if (Number.isFinite(el.trailerVideo.duration) && el.trailerVideo.duration > 0) {
        state.trailer.duration = el.trailerVideo.duration;
      }
      updateTrailerUI();
    });

    el.trailerVideo.addEventListener("ended", () => {
      if (state.trailer.mode !== "video") return;
      state.trailer.playing = false;
      el.trailerPlayer.classList.remove("is-playing");
    });

    el.trailerVideo.addEventListener("error", () => {
      if (state.trailer.mode !== "video") return;
      showTrailerError("Trailer Video Unplayable", describeMediaError(el.trailerVideo.error));
    });

    /* Trailer player controls */
    el.trailerCenterPlay.addEventListener("click", toggleTrailerPlayback);
    el.trailerToggleBtn.addEventListener("click", toggleTrailerPlayback);
    el.trailerStage.addEventListener("click", toggleTrailerPlayback);
    el.trailerVideo.addEventListener("click", toggleTrailerPlayback);

    el.trailerPlayer.addEventListener("keydown", (e) => {
      if (e.target !== el.trailerPlayer) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        toggleTrailerPlayback();
      }
    });

    el.trailerRetryBtn.addEventListener("click", () => {
      resetTrailer();
      playTrailer(true);
    });

    el.trailerFallbackBtn.addEventListener("click", () => {
      playTrailerReel(false);
    });

    el.trailerErrorDismiss.addEventListener("click", () => {
      hideTrailerError();
    });

    el.trailerProgress.addEventListener("click", (e) => seekTrailer(e.clientX));
    el.trailerProgress.addEventListener("keydown", (e) => {
      const step = (state.trailer.mode === "preview" || state.trailer.mode === "canvas-reel") ? 2 : 5;
      if (e.key === "ArrowRight") {
        seekToSeconds(state.trailer.elapsed + step);
      } else if (e.key === "ArrowLeft") {
        seekToSeconds(state.trailer.elapsed - step);
      }
    });

    el.trailerMuteBtn.addEventListener("click", () => {
      state.trailer.muted = !state.trailer.muted;
      el.trailerPlayer.classList.toggle("is-muted", state.trailer.muted);

      if (state.trailer.mode === "youtube" && state.trailer.ytPlayer && state.trailer.ytReady) {
        try {
          if (state.trailer.muted) {
            state.trailer.ytPlayer.mute();
          } else {
            state.trailer.ytPlayer.unMute();
          }
        } catch {
          /* Ignore mute errors */
        }
      } else if (state.trailer.mode === "video") {
        el.trailerVideo.muted = state.trailer.muted;
      }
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

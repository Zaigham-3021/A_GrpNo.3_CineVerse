/* ==========================================================================
   CineVerse – Homepage script (index.html)
   --------------------------------------------------------------------------
   Hero carousel, Trending row, Now Showing / Coming Soon previews and
   Browse by Genre cards.

   CONTENTS
   1. Homepage configuration
   2. Homepage card templates
   3. Hero carousel
   4. Horizontal row controls
   5. Homepage
   ========================================================================== */

/* 1. HOMEPAGE CONFIGURATION ================================================ */
/* Movies featured in the homepage hero carousel (ids from js/movie-data.js). */
const HERO_MOVIE_IDS = [
  "project-hail-mary",
  "the-hunger-games-sunrise-on-the-reaping",
  "avatar-fire-and-ash",
  "dune-part-three"
];

/* Background image used for each genre card. */
const GENRE_IMAGES = {
  Action: "shelter",
  Adventure: "wildwood",
  Comedy: "focker-in-law",
  Drama: "hamnet",
  Horror: "scream-7",
  "Sci-Fi": "project-hail-mary",
  Animation: "hoppers",
  Thriller: "one-battle-after-another"
};

/* 2. HOMEPAGE CARD TEMPLATES =============================================== */
/* Wide card for upcoming releases. */
function createUpcomingCard(movie) {
  const days = daysUntil(movie.releaseDate);
  return `
    <article class="upcoming-card">
      <img class="upcoming-card__bg" src="${movie.backdrop}" alt="" loading="lazy">
      <div class="upcoming-card__poster">
        <img src="${movie.poster}" alt="${escapeHTML(movie.title)} poster" loading="lazy" width="500" height="750">
      </div>
      <div class="upcoming-card__body">
        <span class="upcoming-card__date">${ICONS.calendar}${formatDate(movie.releaseDate)}</span>
        <h3 class="upcoming-card__title">${movie.title}</h3>
        <div class="upcoming-card__genres">${movie.genres.slice(0, 3).map((g) => `<span class="tag">${g}</span>`).join("")}</div>
        <p class="upcoming-card__desc">${movie.overview}</p>
        ${days > 0 ? `<span class="countdown">In cinemas in ${days} day${days === 1 ? "" : "s"}</span>` : ""}
        <button type="button" class="btn btn--secondary btn--sm" data-details="${movie.id}">View Details</button>
      </div>
    </article>`;
}

/* Clickable genre tile that opens the Movies page pre-filtered. */
function createGenreCard(genre) {
  const count = MOVIES.filter((movie) => movie.genres.includes(genre)).length;
  const image = getMovieById(GENRE_IMAGES[genre]);
  return `
    <a class="genre-card" href="movies.html?genre=${encodeURIComponent(genre)}">
      <img src="${image.backdrop}" alt="" loading="lazy">
      <span class="genre-card__name">${genre}<span class="genre-card__count">${count} movies</span></span>
      <span class="genre-card__arrow" aria-hidden="true">${ICONS.arrow}</span>
    </a>`;
}

/* 3. HERO CAROUSEL ======================================================= */
function initHeroCarousel() {
  const hero = $("#hero");
  if (!hero) return;

  const movies = HERO_MOVIE_IDS.map(getMovieById).filter(Boolean);
  const slidesWrap = $(".hero__slides", hero);
  const dotsWrap = $(".hero__dots", hero);

  slidesWrap.innerHTML = movies.map((movie, index) => {
    const label = movie.status === "coming-soon" ? "Coming Soon" : movie.status === "now-showing" ? "Now Showing" : "Featured Movie";
    const isShowing = movie.status === "now-showing";
    return `
      <div class="hero__slide${index === 0 ? " is-active" : ""}" role="group" aria-roledescription="slide" aria-label="${index + 1} of ${movies.length}: ${escapeHTML(movie.title)}" ${index === 0 ? "" : 'aria-hidden="true"'}>
        <img class="hero__bg" src="${movie.backdrop}" alt="Scene from ${escapeHTML(movie.title)}" ${index === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>
        <div class="hero__overlay"></div>
        <div class="container">
          <div class="hero__content">
            <span class="hero__label">${label}</span>
            <h${index === 0 ? 1 : 2} class="hero__title">${movie.title}</h${index === 0 ? 1 : 2}>
            <div class="hero__meta">
              ${ratingHTML(movie)}
              <span class="dot" aria-hidden="true"></span>
              <span>${movie.status === "coming-soon" ? formatDate(movie.releaseDate) : movie.year}</span>
              <span class="dot" aria-hidden="true"></span>
              <span>${genreLabel(movie, 3)}</span>
              ${movie.runtime ? `<span class="dot" aria-hidden="true"></span><span>${formatRuntime(movie.runtime)}</span>` : ""}
            </div>
            <p class="hero__desc">${movie.overview}</p>
            <div class="hero__actions">
              ${isShowing
                ? `<a class="btn btn--primary" href="${bookingUrl(movie)}">${ICONS.ticket}Book Tickets</a>`
                : `<a class="btn btn--primary" href="movies.html">${ICONS.compass}Explore Movies</a>`}
              <a class="btn btn--secondary" href="${trailerUrl(movie)}" target="_blank" rel="noopener">${ICONS.play}Watch Trailer</a>
            </div>
          </div>
        </div>
      </div>`;
  }).join("");

  dotsWrap.innerHTML = movies
    .map((movie, index) => `<button type="button" class="hero__dot${index === 0 ? " is-active" : ""}" aria-label="Show ${escapeHTML(movie.title)}"${index === 0 ? ' aria-current="true"' : ""}></button>`)
    .join("");

  const slides = $$(".hero__slide", hero);
  const dots = $$(".hero__dot", hero);
  let current = 0;
  let timer = null;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Show slide number `index`, wrapping around at both ends. */
  function goTo(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === current);
      slide.toggleAttribute("aria-hidden", i !== current);
      $$("a, button", slide).forEach((el) => (el.tabIndex = i === current ? 0 : -1));
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === current);
      if (i === current) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  }

  function start() {
    if (reduceMotion) return;
    stop();
    timer = setInterval(() => goTo(current + 1), 7000);
  }
  function stop() {
    clearInterval(timer);
  }

  $(".hero__prev", hero).addEventListener("click", () => { goTo(current - 1); start(); });
  $(".hero__next", hero).addEventListener("click", () => { goTo(current + 1); start(); });
  dots.forEach((dot, i) => dot.addEventListener("click", () => { goTo(i); start(); }));

  // Pause while the user is hovering or using the keyboard inside the hero.
  hero.addEventListener("mouseenter", stop);
  hero.addEventListener("mouseleave", start);
  hero.addEventListener("focusin", stop);
  hero.addEventListener("focusout", start);

  goTo(0);
  start();
}

/* 4. HORIZONTAL ROW CONTROLS ============================================= */
/* Prev / next buttons scroll a row by one "page" of cards. */
function initRowControls(row, prevBtn, nextBtn) {
  if (!row || !prevBtn || !nextBtn) return;
  const update = () => {
    prevBtn.disabled = row.scrollLeft <= 4;
    nextBtn.disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
  };
  prevBtn.addEventListener("click", () => row.scrollBy({ left: -row.clientWidth, behavior: "smooth" }));
  nextBtn.addEventListener("click", () => row.scrollBy({ left: row.clientWidth, behavior: "smooth" }));
  row.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}

/* 5. HOMEPAGE =========================================================== */
function initPage() {
  initHeroCarousel();

  const trendingRow = $("#trending-row");
  trendingRow.innerHTML = getMoviesByStatus("trending").map(createMovieCard).join("");
  initRowControls(trendingRow, $("#trending-prev"), $("#trending-next"));

  const nowShowing = sortMovies(getMoviesByStatus("now-showing"), "rating-desc").slice(0, 4);
  $("#now-showing-grid").innerHTML = nowShowing.map(createShowingCard).join("");

  const upcoming = getMoviesByStatus("coming-soon")
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate))
    .slice(0, 4);
  $("#coming-soon-grid").innerHTML = upcoming.map(createUpcomingCard).join("");

  $("#genre-grid").innerHTML = GENRES.map(createGenreCard).join("");
}

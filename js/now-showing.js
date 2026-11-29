/* ==========================================================================
<<<<<<< Updated upstream
   CineVerse – now-showing.js
   Page-specific JavaScript for the Now Showing page (now-showing.html).

   Depends on: js/movies.js (MOVIES data), js/script.js (shared utilities).
   This file runs AFTER script.js, so all shared functions are available.
   ========================================================================== */

/* initNowShowingPage() is defined in script.js and called by its DOMContentLoaded.
   No additional code is needed here — this file exists as the designated
   now-showing JS file for organisational clarity and can be extended as needed. */

/* Example: any now-showing-exclusive enhancements go below this line. */
=======
   CineVerse – Now Showing page script (now-showing.html)
   --------------------------------------------------------------------------
   Featured movie banner plus search, genre filter and sorting for films
   currently in cinemas.

   CONTENTS
   1. Now showing configuration
   2. Now showing page
   ========================================================================== */

/* 1. NOW SHOWING CONFIGURATION ============================================= */
/* Movie featured at the top of the Now Showing page. */
const FEATURED_NOW_SHOWING_ID = "the-hunger-games-sunrise-on-the-reaping";

/* 2. NOW SHOWING PAGE =================================================== */
function initPage() {
  const showing = getMoviesByStatus("now-showing");
  const featured = getMovieById(FEATURED_NOW_SHOWING_ID) || showing[0];

  $("#featured-movie").innerHTML = `
    <img class="featured__bg" src="${featured.backdrop}" alt="">
    <div class="featured__poster"><img src="${featured.poster}" alt="${escapeHTML(featured.title)} poster"></div>
    <div class="featured__body">
      <div class="featured__tags">
        <span class="pill pill--cyan">In Cinemas Now</span>
        ${featured.genres.map((g) => `<span class="tag">${g}</span>`).join("")}
      </div>
      <h2>${featured.title}</h2>
      <div class="hero__meta">
        ${ratingHTML(featured)}
        <span class="dot" aria-hidden="true"></span><span>${featured.year}</span>
        <span class="dot" aria-hidden="true"></span><span>${formatRuntime(featured.runtime)}</span>
      </div>
      <p>${featured.overview}</p>
      <div class="featured__actions">
        <a class="btn btn--primary" href="${bookingUrl(featured)}">${ICONS.ticket}Book Tickets</a>
        <a class="btn btn--secondary" href="${trailerUrl(featured)}" target="_blank" rel="noopener">${ICONS.play}Watch Trailer</a>
      </div>
    </div>`;

  const state = { search: "", genre: "All", sort: "rating-desc" };
  const searchInput = $("#showing-search");
  const clearBtn = $("#search-clear");
  const chips = $("#genre-filters");
  const sortSelect = $("#sort-select");
  const grid = $("#showing-grid");
  const empty = $("#empty-state");
  const count = $("#results-count");

  // Only offer genres that at least one showing movie has.
  const genres = GENRES.filter((g) => showing.some((m) => m.genres.includes(g)));
  renderGenreChips(chips, genres, state.genre);

  function render() {
    const results = sortMovies(filterMovies(showing, state), state.sort);
    grid.innerHTML = results.map(createShowingCard).join("");
    empty.hidden = results.length > 0;
    grid.hidden = results.length === 0;
    clearBtn.hidden = state.search.length === 0;
    count.innerHTML = `<strong>${results.length}</strong> of ${showing.length} movies in cinemas`;
  }

  function resetFilters() {
    Object.assign(state, { search: "", genre: "All", sort: "rating-desc" });
    searchInput.value = "";
    sortSelect.value = "rating-desc";
    setActiveChip(chips, "All");
    render();
  }

  searchInput.addEventListener("input", () => { state.search = searchInput.value; render(); });
  clearBtn.addEventListener("click", () => { state.search = ""; searchInput.value = ""; render(); searchInput.focus(); });
  chips.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    state.genre = chip.dataset.genre;
    setActiveChip(chips, state.genre);
    render();
  });
  sortSelect.addEventListener("change", () => { state.sort = sortSelect.value; render(); });
  $$("[data-reset-filters]").forEach((btn) => btn.addEventListener("click", resetFilters));

  render();
}
>>>>>>> Stashed changes

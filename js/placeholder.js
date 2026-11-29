/* ==========================================================================
<<<<<<< Updated upstream
   CineVerse – placeholder.js
   Page-specific JavaScript for the Placeholder page (placeholder.html).

   Depends on: js/movies.js (MOVIES data), js/script.js (shared utilities).
   This file runs AFTER script.js, so all shared functions are available.
   ========================================================================== */

/* initPlaceholderPage() is defined in script.js and called by its DOMContentLoaded.
   No additional code is needed here — this file exists as the designated
   placeholder JS file for organisational clarity and can be extended as needed. */

/* Example: any placeholder-exclusive enhancements go below this line. */
=======
   CineVerse – Placeholder page script (placeholder.html)
   --------------------------------------------------------------------------
   Fills the booking / login / info placeholder page from the ?page= and
   ?movie= URL parameters. No booking is ever made.

   CONTENTS
   1. Placeholder page
   ========================================================================== */

/* 1. PLACEHOLDER PAGE =================================================== */
/*
  placeholder.html?page=booking&movie=id  – stand-in for the group's cinema
  selection page. It never claims a ticket has been booked.
*/
const PLACEHOLDER_CONTENT = {
  booking: {
    label: "Booking",
    title: "Cinema Selection",
    text: "This is where the group's cinema and showtime selection page will be connected."
  },
  login: { label: "Account", title: "Login / Sign Up", text: "Account login and registration will be added by another team member." },
  about: { label: "Company", title: "About Us", text: "Learn about CineVerse and our mission to make every movie night memorable. This page is coming soon." },
  contact: { label: "Support", title: "Contact Us", text: "Our contact page is coming soon. For now, reach us at hello@cineverse.example." },
  privacy: { label: "Legal", title: "Privacy Policy", text: "Our privacy policy page is being prepared." },
  terms: { label: "Legal", title: "Terms and Conditions", text: "Our terms and conditions page is being prepared." }
};

function initPage() {
  const params = new URLSearchParams(window.location.search);
  const key = PLACEHOLDER_CONTENT[params.get("page")] ? params.get("page") : "booking";
  const content = PLACEHOLDER_CONTENT[key];
  const movie = getMovieById(params.get("movie"));

  document.title = `${content.title} | CineVerse`;
  $("#placeholder-label").textContent = content.label;
  $("#placeholder-title").textContent = content.title;
  $("#placeholder-text").textContent = content.text;

  if (key === "booking") {
    $("#placeholder-notice").hidden = false;
    if (movie) {
      const box = $("#placeholder-movie");
      box.hidden = false;
      box.innerHTML = `
        <img src="${movie.poster}" alt="${escapeHTML(movie.title)} poster">
        <div>
          <h2>${movie.title}</h2>
          <p>${genreLabel(movie)} &middot; ${formatRuntime(movie.runtime)}</p>
          ${ratingHTML(movie)}
        </div>`;
    }
  }
}
>>>>>>> Stashed changes

# CineVerse

*Your Movie. Your Moment. Your Universe.*

University cinema ticket-booking website built with HTML5, CSS3 and Vanilla JavaScript (no frameworks).

## Pages
- `index.html`: homepage (hero carousel, Trending, Now Showing, Coming Soon, Browse by Genre, promo banner)
- `movies.html`: full catalogue with search, genre/rating/year filters, sorting, and an empty state
- `now-showing.html`: featured film and films in cinemas, with search, genre filter, sorting, and Book Tickets
- `placeholder.html`: placeholder for booking, login and footer pages (no booking is made)

## Structure
```
<<<<<<< Updated upstream
css/style.css   shared design system (tokens, nav, cards, toolbar, footer, responsive)
js/movies.js    single source of movie data
js/script.js    shared + page-specific behaviour (data-page on <body>)
assets/         local posters, backdrops, favicon
```

=======
css/style.css        shared styles: design tokens, base, navigation, cards, toolbar, dialog, footer
css/home.css         homepage only: hero carousel, Trending row, Coming Soon, genres, promo
css/movies.css       Movies page only: filter selector layout
css/now-showing.css  Now Showing only: featured movie banner
css/placeholder.css  placeholder page only
js/movie-data.js     single source of movie data
js/script.js         shared JavaScript: helpers, cards, filtering/sorting, navbar, dialog
js/home.js           homepage: hero carousel, rows, previews, genre cards
js/movies.js         Movies page: search, filters, sorting, URL parameters
js/now-showing.js    Now Showing: featured banner, search, filter, sorting
js/placeholder.js    placeholder page content
assets/              local posters, backdrops, favicon
```

Every page loads `css/style.css` plus its own CSS file, and `js/movie-data.js`, `js/script.js` plus its own JS file. Each page script defines `initPage()`, which `js/script.js` calls on start-up.

>>>>>>> Stashed changes
Open `index.html` directly, or serve the folder (for example `python3 -m http.server`). All paths are relative, so the site works on GitHub Pages.

Movie data and images come from The Movie Database (TMDB). This product uses TMDB data but is not endorsed or certified by TMDB.

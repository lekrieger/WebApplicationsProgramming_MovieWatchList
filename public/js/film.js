// Film detail page: loads one film by ?id= and shows its details,
// or displays a "Film not found" message when the id is missing or invalid.
// Needs api.js to be loaded first (it provides apiRequest).

const filmDetail = document.getElementById('film-detail');
const MAX_STARS = 5;

function starsText(rating) {
  const filled = rating || 0;
  return '★'.repeat(filled) + '☆'.repeat(MAX_STARS - filled);
}

function showNotFound() {
  document.title = 'Film not found – Movie Watch List';

  const heading = document.createElement('h1');
  heading.textContent = 'Film not found';

  const message = document.createElement('p');
  message.textContent = 'The film you are looking for does not exist or may have been deleted.';

  const backLink = document.createElement('a');
  backLink.href = 'index.html';
  backLink.textContent = 'Back to To-watch list';

  filmDetail.replaceChildren(heading, message, backLink);
}

function showError(errorMessage) {
  const heading = document.createElement('h1');
  heading.textContent = 'Could not load film';

  const message = document.createElement('p');
  message.className = 'error';
  message.textContent = errorMessage;

  filmDetail.replaceChildren(heading, message);
}

function renderFilm(film) {
  document.title = `${film.title} – Movie Watch List`;

  filmDetail.querySelector('h1').textContent = film.title;
  document.getElementById('film-year').textContent = String(film.release_year);
  document.getElementById('film-genre').textContent = film.genre || 'None';
  document.getElementById('film-notes').textContent = film.notes || 'None';
  document.getElementById('film-status').textContent = film.watched ? 'Watched' : 'To watch';

  // Read-only star display; step 27 replaces #stars with interactive buttons.
  const starsContainer = document.getElementById('stars');
  const ratingDisplay = document.createElement('p');
  ratingDisplay.className = 'film-card-rating';
  ratingDisplay.textContent = starsText(film.rating);
  ratingDisplay.setAttribute(
    'aria-label',
    film.rating ? `${film.rating} out of ${MAX_STARS} stars` : 'Not rated'
  );
  starsContainer.replaceChildren(ratingDisplay);

  document.getElementById('review').value = film.review || '';
  document.getElementById('edit-link').href = `film-form.html?id=${film.id}`;

  // Watched is one-way, so hide the button if the film is already watched.
  const markWatchedBtn = document.getElementById('mark-watched');
  markWatchedBtn.hidden = Boolean(film.watched);
}

async function loadFilm() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    showNotFound();
    return;
  }

  try {
    const film = await apiRequest('GET', `/api/films/${encodeURIComponent(id)}`);
    renderFilm(film);
  } catch (err) {
    if (err.status === 404) {
      showNotFound();
    } else {
      showError(err.message);
    }
  }
}

loadFilm();
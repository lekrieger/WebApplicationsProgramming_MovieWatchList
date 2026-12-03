// Film detail page: loads one film by ?id=, shows its details,
// and lets the user rate it with 1-5 clickable stars.
// Needs api.js and stars.js to be loaded first.

const filmDetail = document.getElementById('film-detail');
let currentFilm = null;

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

async function handleRate(newRating) {
  if (!currentFilm) {
    return;
  }

  const errorEl = document.getElementById('rating-error');
  if (errorEl) {
    errorEl.textContent = '';
  }

  try {
    const updated = await apiRequest('PATCH', `/api/films/${currentFilm.id}/rating`, {
      rating: newRating,
      review: currentFilm.review,
    });
    currentFilm = updated;
    renderStarRating(document.getElementById('stars'), currentFilm.rating, handleRate);
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = err.message;
    }
  }
}

function renderFilm(film) {
  currentFilm = film;
  document.title = `${film.title} – Movie Watch List`;

  filmDetail.querySelector('h1').textContent = film.title;
  document.getElementById('film-year').textContent = String(film.release_year);
  document.getElementById('film-genre').textContent = film.genre || 'None';
  document.getElementById('film-notes').textContent = film.notes || 'None';
  document.getElementById('film-status').textContent = film.watched ? 'Watched' : 'To watch';

  renderStarRating(document.getElementById('stars'), film.rating, handleRate);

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
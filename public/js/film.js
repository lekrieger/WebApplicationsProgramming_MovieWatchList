// Film detail page: loads one film by ?id=, shows its details,
// lets the user rate it with 1-5 stars, saves an optional review (max 300 chars),
// and marks it as watched.
// Needs api.js and stars.js to be loaded first.

const filmDetail = document.getElementById('film-detail');
const reviewForm = document.getElementById('review-form');
const reviewInput = document.getElementById('review');
const reviewCounter = document.getElementById('review-counter');
const reviewError = document.getElementById('review-error');
const reviewStatus = document.getElementById('review-status');
const markWatchedButton = document.getElementById('mark-watched');
const watchedError = document.getElementById('watched-error');

const REVIEW_MAX = 300;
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

function updateReviewCounter() {
  const length = reviewInput.value.trim().length;
  reviewCounter.textContent = `${length} / ${REVIEW_MAX}`;
  reviewCounter.classList.toggle('is-over-limit', length > REVIEW_MAX);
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

async function handleReviewSubmit(event) {
  event.preventDefault();

  if (!currentFilm) {
    return;
  }

  reviewError.textContent = '';
  reviewStatus.textContent = '';
  reviewInput.removeAttribute('aria-invalid');

  const trimmedReview = reviewInput.value.trim();

  if (trimmedReview.length > REVIEW_MAX) {
    reviewError.textContent = `Review must be at most ${REVIEW_MAX} characters.`;
    reviewInput.setAttribute('aria-invalid', 'true');
    reviewInput.focus();
    return;
  }

  try {
    const updated = await apiRequest('PATCH', `/api/films/${currentFilm.id}/rating`, {
      rating: currentFilm.rating,
      review: trimmedReview === '' ? null : trimmedReview,
    });
    currentFilm = updated;
    reviewInput.value = currentFilm.review || '';
    updateReviewCounter();
    reviewStatus.textContent = 'Review saved.';
  } catch (err) {
    reviewError.textContent = err.fieldErrors.review || err.fieldErrors.rating || err.message;
    reviewInput.setAttribute('aria-invalid', 'true');
    reviewInput.focus();
  }
}

// Marks the film as watched. On success the status changes to "Watched"
// and the button disappears, because watched is one-way.
async function handleMarkWatched() {
  if (!currentFilm) {
    return;
  }

  markWatchedButton.disabled = true; // prevents a second click while the request runs
  watchedError.textContent = '';

  try {
    const updated = await apiRequest('PATCH', `/api/films/${currentFilm.id}/watched`);
    currentFilm = updated;
    // Only the status changes. Calling renderFilm() here would reset the
    // review box and lose a review the user typed but has not saved yet.
    renderWatchedStatus(currentFilm);
  } catch (err) {
    watchedError.textContent = err.message;
  } finally {
    markWatchedButton.disabled = false;
  }
}

// Shows "Watched" or "To watch". Watched is one-way, so the
// "Mark as watched" button is hidden once the film is watched.
function renderWatchedStatus(film) {
  document.getElementById('film-status').textContent = film.watched ? 'Watched' : 'To watch';
  markWatchedButton.hidden = Boolean(film.watched);
}

function renderFilm(film) {
  currentFilm = film;
  document.title = `${film.title} – Movie Watch List`;

  filmDetail.querySelector('h1').textContent = film.title;
  document.getElementById('film-year').textContent = String(film.release_year);
  document.getElementById('film-genre').textContent = film.genre || 'None';
  document.getElementById('film-notes').textContent = film.notes || 'None';
  renderWatchedStatus(film);

  renderStarRating(document.getElementById('stars'), film.rating, handleRate);

  reviewInput.value = film.review || '';
  updateReviewCounter();
  document.getElementById('edit-link').href = `film-form.html?id=${film.id}`;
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

reviewInput.addEventListener('input', () => {
  reviewStatus.textContent = '';
  updateReviewCounter();
});

reviewForm.addEventListener('submit', handleReviewSubmit);
markWatchedButton.addEventListener('click', handleMarkWatched);

loadFilm();
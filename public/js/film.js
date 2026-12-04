// Film detail page: loads one film by ?id=, shows its details,
// lets the user rate it with 1-5 stars, saves an optional review (max 300 chars),
// marks it as watched or unwatched, and deletes it after confirmation.
// Needs api.js and stars.js to be loaded first.

const filmLoading = document.getElementById('film-loading');
const filmDetail = document.getElementById('film-detail');
const reviewForm = document.getElementById('review-form');
const reviewInput = document.getElementById('review');
const reviewCounter = document.getElementById('review-counter');
const reviewError = document.getElementById('review-error');
const reviewStatus = document.getElementById('review-status');
const ratingStatus = document.getElementById('rating-status');
const markWatchedButton = document.getElementById('mark-watched');
const markUnwatchedButton = document.getElementById('mark-unwatched');
const deleteButton = document.getElementById('delete-film');
const watchedError = document.getElementById('watched-error');

const REVIEW_MAX = 300;
let currentFilm = null;

function showNotFound() {
  filmLoading.hidden = true;
  filmDetail.hidden = false;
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
  filmLoading.hidden = true;
  filmDetail.hidden = false;

  const heading = document.createElement('h1');
  heading.textContent = 'Could not load film';

  const message = document.createElement('p');
  message.className = 'error';
  message.setAttribute('role', 'alert');
  message.textContent = errorMessage;

  const backLink = document.createElement('a');
  backLink.href = 'index.html';
  backLink.textContent = 'Back to To-watch list';

  filmDetail.replaceChildren(heading, message, backLink);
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
  ratingStatus.textContent = '';

  try {
    // Only the rating is sent, so the server keeps the saved review as it is.
    const updated = await apiRequest('PATCH', `/api/films/${currentFilm.id}/rating`, {
      rating: newRating,
    });
    currentFilm = updated;
    const starsContainer = document.getElementById('stars');
    renderStarRating(starsContainer, currentFilm.rating, handleRate);
    // The old star buttons were replaced, so put keyboard focus back on the clicked star.
    starsContainer.querySelectorAll('.star-btn')[newRating - 1].focus();
    ratingStatus.textContent = `Rating saved: ${newRating} out of 5 stars.`;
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
    // Only the review is sent, so the server keeps the saved rating as it is.
    const updated = await apiRequest('PATCH', `/api/films/${currentFilm.id}/rating`, {
      review: trimmedReview === '' ? null : trimmedReview,
    });
    currentFilm = updated;
    reviewInput.value = currentFilm.review || '';
    updateReviewCounter();
    reviewStatus.textContent = 'Review saved.';
  } catch (err) {
    reviewError.textContent = err.fieldErrors.review || err.message;
    reviewInput.setAttribute('aria-invalid', 'true');
    reviewInput.focus();
  }
}

// Marks the film as watched (action 'watched') or moves it back to the
// to-watch list (action 'unwatched'). `button` is the button that was clicked.
async function changeWatchedStatus(action, button) {
  if (!currentFilm) {
    return;
  }

  button.disabled = true; // prevents a second click while the request runs
  watchedError.textContent = '';

  try {
    const updated = await apiRequest('PATCH', `/api/films/${currentFilm.id}/${action}`);
    currentFilm = updated;
    // Only the status changes. Calling renderFilm() here would reset the
    // review box and lose a review the user typed but has not saved yet.
    renderWatchedStatus(currentFilm);
    // The clicked button is now hidden, so move keyboard focus to the one that replaced it.
    (currentFilm.watched ? markUnwatchedButton : markWatchedButton).focus();
  } catch (err) {
    watchedError.textContent = err.message;
  } finally {
    button.disabled = false;
  }
}

// Asks for confirmation, deletes the film via DELETE /api/films/:id,
// and redirects back to the matching list page.
async function handleDelete() {
  if (!currentFilm) {
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to delete "${currentFilm.title}"?`
  );
  if (!confirmed) {
    return;
  }

  deleteButton.disabled = true;
  watchedError.textContent = '';

  try {
    await apiRequest('DELETE', `/api/films/${currentFilm.id}`);
    window.location.href = currentFilm.watched ? 'watched.html' : 'index.html';
  } catch (err) {
    watchedError.textContent = err.message;
    deleteButton.disabled = false;
  }
}

// Shows "Watched" or "To watch", and only the button that fits:
// "Mark as watched" for an unwatched film, "Mark as unwatched" for a watched one.
function renderWatchedStatus(film) {
  const isWatched = Boolean(film.watched);
  document.getElementById('film-status').textContent = isWatched ? 'Watched' : 'To watch';
  markWatchedButton.hidden = isWatched;
  markUnwatchedButton.hidden = !isWatched;
}

function renderFilm(film) {
  currentFilm = film;
  filmLoading.hidden = true;
  filmDetail.hidden = false;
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
markWatchedButton.addEventListener('click', () => changeWatchedStatus('watched', markWatchedButton));
markUnwatchedButton.addEventListener('click', () => changeWatchedStatus('unwatched', markUnwatchedButton));
deleteButton.addEventListener('click', handleDelete);

loadFilm();
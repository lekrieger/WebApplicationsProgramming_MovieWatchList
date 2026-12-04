// Watched page: loads the watched films and shows one card with stars for each.
// Needs api.js to be loaded first (it provides apiRequest).

const filmList = document.getElementById('film-list');
const sortSelect = document.getElementById('sort-by');
const orderSelect = document.getElementById('sort-order');

const MAX_STARS = 5;

function showLoading() {
  const message = document.createElement('p');
  message.className = 'info-message';
  message.setAttribute('role', 'status');
  message.textContent = 'Loading watched films…';
  filmList.replaceChildren(message);
}

function showEmptyState() {
  const box = document.createElement('div');
  box.className = 'empty-state';

  const text = document.createElement('p');
  text.textContent = 'You have not watched any films yet.';

  const link = document.createElement('a');
  link.className = 'button button-secondary';
  link.href = 'index.html';
  link.textContent = 'Go to To-watch list';

  box.append(text, link);
  filmList.replaceChildren(box);
}

function showError(errorMessage) {
  const message = document.createElement('p');
  message.className = 'error';
  message.setAttribute('role', 'alert');
  message.textContent = errorMessage;
  filmList.replaceChildren(message);
}

// Turns a rating into "★★★★☆". An empty rating (null) gives "☆☆☆☆☆".
function starsText(rating) {
  const filled = rating || 0;
  return '★'.repeat(filled) + '☆'.repeat(MAX_STARS - filled);
}

// Builds one card element in the structure that css/style.css expects.
// textContent is used (not innerHTML), so film text can never inject HTML.
function createFilmCard(film) {
  const card = document.createElement('article');
  card.className = 'film-card';

  const title = document.createElement('h2');
  title.className = 'film-card-title';
  const link = document.createElement('a');
  link.href = `film.html?id=${film.id}`;
  link.textContent = film.title;
  title.appendChild(link);

  // "1999, Science fiction", or just "1999" when there is no genre.
  const meta = document.createElement('p');
  meta.className = 'film-card-meta';
  meta.textContent = film.genre
    ? `${film.release_year}, ${film.genre}`
    : String(film.release_year);

  // The symbols are decoration; the label tells screen readers the real value.
  const rating = document.createElement('p');
  rating.className = 'film-card-rating';
  rating.textContent = starsText(film.rating);
  rating.setAttribute(
    'aria-label',
    film.rating ? `${film.rating} out of ${MAX_STARS} stars` : 'Not rated'
  );

  card.append(title, meta, rating);
  return card;
}

// Counts the calls to loadFilms(). Only the newest request may update the list,
// so after quick sort changes a slow, older response cannot replace a newer one.
let latestRequestId = 0;

async function loadFilms() {
  latestRequestId += 1;
  const requestId = latestRequestId;
  showLoading();

  const params = new URLSearchParams({ watched: '1' });

  if (sortSelect.value) {
    params.set('sort', sortSelect.value);
  }
  if (orderSelect.value) {
    params.set('order', orderSelect.value);
  }

  try {
    const films = await apiRequest('GET', `/api/films?${params.toString()}`);
    if (requestId !== latestRequestId) {
      return; // a newer request was started meanwhile; its result will be shown
    }
    if (films.length === 0) {
      showEmptyState();
      return;
    }
    filmList.replaceChildren(...films.map(createFilmCard));
  } catch (err) {
    if (requestId === latestRequestId) {
      showError(err.message);
    }
  }
}

sortSelect.addEventListener('change', loadFilms);
orderSelect.addEventListener('change', loadFilms);

loadFilms();
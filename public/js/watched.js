// Watched page: loads the watched films and shows one card with stars for each.
// Needs api.js to be loaded first (it provides apiRequest).

const filmList = document.getElementById('film-list');
const sortSelect = document.getElementById('sort-by');
const orderSelect = document.getElementById('sort-order');

const MAX_STARS = 5;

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

async function loadFilms() {
  const params = new URLSearchParams({ watched: '1' });

  if (sortSelect.value) {
    params.set('sort', sortSelect.value);
  }
  if (orderSelect.value) {
    params.set('order', orderSelect.value);
  }

  try {
    const films = await apiRequest('GET', `/api/films?${params.toString()}`);
    filmList.replaceChildren(...films.map(createFilmCard));
  } catch (err) {
    const message = document.createElement('p');
    message.className = 'error';
    message.textContent = err.message;
    filmList.replaceChildren(message);
  }
}

sortSelect.addEventListener('change', loadFilms);
orderSelect.addEventListener('change', loadFilms);

loadFilms();
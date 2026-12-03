// To-watch page: loads the unwatched films and shows one card for each.
// Needs api.js to be loaded first (it provides apiRequest).

const filmList = document.getElementById('film-list');

function showLoading() {
  const message = document.createElement('p');
  message.className = 'info-message';
  message.setAttribute('role', 'status');
  message.textContent = 'Loading films...';
  filmList.replaceChildren(message);
}

function showEmptyState() {
  const box = document.createElement('div');
  box.className = 'empty-state';

  const text = document.createElement('p');
  text.textContent = 'Your to-watch list is empty.';

  const link = document.createElement('a');
  link.className = 'button';
  link.href = 'film-form.html';
  link.textContent = 'Add a film';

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

  card.append(title, meta);
  return card;
}

async function loadFilms() {
  showLoading();

  try {
    // Without sort/order the API returns the newest films first.
    const films = await apiRequest('GET', '/api/films?watched=0');
    if (films.length === 0) {
      showEmptyState();
      return;
    }
    filmList.replaceChildren(...films.map(createFilmCard));
  } catch (err) {
    showError(err.message);
  }
}

loadFilms();
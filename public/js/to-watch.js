// To-watch page: loads the unwatched films and shows one card for each.
// Needs api.js to be loaded first (it provides apiRequest).

const filmList = document.getElementById('film-list');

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
  try {
    // Without sort/order the API returns the newest films first.
    const films = await apiRequest('GET', '/api/films?watched=0');
    filmList.replaceChildren(...films.map(createFilmCard));
  } catch (err) {
    const message = document.createElement('p');
    message.className = 'error';
    message.textContent = err.message;
    filmList.replaceChildren(message);
  }
}

loadFilms();

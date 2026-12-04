// Add / Edit film page:
// - Without ?id=: creates a new film via POST /api/films and redirects to index.html.
// - With ?id=: loads the film via GET /api/films/:id, prefills the form,
//   updates it via PUT /api/films/:id, and redirects to film.html?id=.
// Needs api.js and validation.js to be loaded first.

const mainEl = document.querySelector('main');
const pageHeading = mainEl.querySelector('h1');
const filmForm = document.getElementById('film-form');
const formError = document.getElementById('form-error');
const formLoading = document.getElementById('form-loading');
const submitBtn = filmForm.querySelector('button[type="submit"]');
const cancelLink = filmForm.querySelector('.form-actions a');

const params = new URLSearchParams(window.location.search);
const editId = params.get('id');
const isEditMode = editId !== null;

const fields = {
  title: {
    input: document.getElementById('title'),
    error: document.getElementById('title-error'),
  },
  release_year: {
    input: document.getElementById('release-year'),
    error: document.getElementById('release-year-error'),
  },
  genre: {
    input: document.getElementById('genre'),
    error: document.getElementById('genre-error'),
  },
  notes: {
    input: document.getElementById('notes'),
    error: document.getElementById('notes-error'),
  },
};

function clearFieldError(field) {
  field.error.textContent = '';
  field.input.removeAttribute('aria-invalid');
}

function clearErrors() {
  formError.textContent = '';
  Object.values(fields).forEach(clearFieldError);
}

function showFieldErrors(errors) {
  let firstInvalidInput = null;

  Object.entries(errors).forEach(([fieldName, message]) => {
    const field = fields[fieldName];
    if (!field) {
      return;
    }

    field.error.textContent = message;
    field.input.setAttribute('aria-invalid', 'true');

    if (!firstInvalidInput) {
      firstInvalidInput = field.input;
    }
  });

  if (firstInvalidInput) {
    firstInvalidInput.focus();
  }
}

function showNotFound() {
  document.title = 'Film not found – Movie Watch List';

  const heading = document.createElement('h1');
  heading.textContent = 'Film not found';

  const message = document.createElement('p');
  message.textContent = 'The film you want to edit does not exist or may have been deleted.';

  const backLink = document.createElement('a');
  backLink.href = 'index.html';
  backLink.textContent = 'Back to To-watch list';

  mainEl.replaceChildren(heading, message, backLink);
}

function showLoadError(errorMessage) {
  const heading = document.createElement('h1');
  heading.textContent = 'Could not load film';

  const message = document.createElement('p');
  message.className = 'error';
  message.textContent = errorMessage;

  mainEl.replaceChildren(heading, message);
}

async function initEditMode() {
  document.title = 'Edit film – Movie Watch List';
  pageHeading.textContent = 'Edit film';
  submitBtn.textContent = 'Save changes';

  const addNavLink = document.querySelector('nav a[aria-current="page"]');
  if (addNavLink) {
    addNavLink.removeAttribute('aria-current');
  }

  if (editId === '') {
    showNotFound();
    return;
  }

  cancelLink.href = `film.html?id=${encodeURIComponent(editId)}`;
  // Hide the empty form until the film's data is filled in.
  filmForm.hidden = true;
  formLoading.hidden = false;

  try {
    const film = await apiRequest('GET', `/api/films/${encodeURIComponent(editId)}`);
    fields.title.input.value = film.title;
    fields.release_year.input.value = String(film.release_year);
    fields.genre.input.value = film.genre || '';
    fields.notes.input.value = film.notes || '';
    formLoading.hidden = true;
    filmForm.hidden = false;
  } catch (err) {
    if (err.status === 404) {
      showNotFound();
    } else {
      showLoadError(err.message);
    }
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  clearErrors();

  const rawData = {
    title: fields.title.input.value,
    release_year: fields.release_year.input.value,
    genre: fields.genre.input.value,
    notes: fields.notes.input.value,
  };

  const { errors, values } = validateFilm(rawData);

  if (Object.keys(errors).length > 0) {
    showFieldErrors(errors);
    return;
  }

  // "Save film" or "Save changes", restored if the request fails
  const submitLabel = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving…';

  try {
    if (isEditMode) {
      await apiRequest('PUT', `/api/films/${encodeURIComponent(editId)}`, values);
      window.location.href = `film.html?id=${encodeURIComponent(editId)}`;
    } else {
      await apiRequest('POST', '/api/films', values);
      window.location.href = 'index.html';
    }
  } catch (err) {
    submitBtn.disabled = false;
    submitBtn.textContent = submitLabel;

    if (err.status === 400 && Object.keys(err.fieldErrors).length > 0) {
      showFieldErrors(err.fieldErrors);
    } else if (err.status === 409) {
      showFieldErrors({ title: err.message });
    } else {
      formError.textContent = err.message;
    }
  }
}

Object.values(fields).forEach((field) => {
  field.input.addEventListener('input', () => {
    clearFieldError(field);
    formError.textContent = '';
  });
});

filmForm.addEventListener('submit', handleSubmit);

if (isEditMode) {
  initEditMode();
}
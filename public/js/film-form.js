// Add film page: validates the form in the browser, submits to POST /api/films,
// and displays server validation (400) or duplicate (409) errors next to fields.
// Needs api.js and validation.js to be loaded first.

const filmForm = document.getElementById('film-form');
const formError = document.getElementById('form-error');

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

  try {
    await apiRequest('POST', '/api/films', values);
    window.location.href = 'index.html';
  } catch (err) {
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
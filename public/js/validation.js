// Browser-side validation rules for the film form.
// Mirrors the server rules in validation.js so users get instant feedback.

const TITLE_MAX = 100;
const GENRE_MAX = 50;
const NOTES_MAX = 500;
const MIN_YEAR = 1888;
const YEARS_AHEAD = 5;

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Validates raw form values and returns { errors, values }.
function validateFilm(data) {
  const input = data || {};
  const errors = {};

  const title = cleanText(input.title);
  const genre = cleanText(input.genre);
  const notes = cleanText(input.notes);

  if (title === '') {
    errors.title = 'Title is required.';
  } else if (title.length > TITLE_MAX) {
    errors.title = `Title must be at most ${TITLE_MAX} characters.`;
  }

  const maxYear = new Date().getFullYear() + YEARS_AHEAD;
  const yearText = String(input.release_year ?? '').trim();
  const releaseYear = Number(yearText);

  if (yearText === '') {
    errors.release_year = 'Release year is required.';
  } else if (!Number.isInteger(releaseYear)) {
    errors.release_year = 'Release year must be a whole number.';
  } else if (releaseYear < MIN_YEAR || releaseYear > maxYear) {
    errors.release_year = `Release year must be between ${MIN_YEAR} and ${maxYear}.`;
  }

  if (genre.length > GENRE_MAX) {
    errors.genre = `Genre must be at most ${GENRE_MAX} characters.`;
  }

  if (notes.length > NOTES_MAX) {
    errors.notes = `Notes must be at most ${NOTES_MAX} characters.`;
  }

  return {
    errors,
    values: {
      title,
      release_year: releaseYear,
      genre: genre === '' ? null : genre,
      notes: notes === '' ? null : notes,
    },
  };
}
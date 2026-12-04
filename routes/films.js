// Routes for /api/films.
const express = require('express');
const db = require('../db');
const { validateFilm, validateRating } = require('../validation');

const router = express.Router();

// Allowlists for query filtering and sorting on GET /api/films.
const ALLOWED_WATCHED = new Set(['0', '1']);
const SORT_COLUMNS = {
  rating: 'rating',
  year: 'release_year',
};
const SORT_ORDERS = {
  asc: 'ASC',
  desc: 'DESC',
};

// Check if another film already has the same title (case-insensitive) and year.
// The titles are compared in JavaScript, because SQLite's LOWER() only
// lowercases A-Z: "AMÉLIE" and "Amélie" would not count as the same title.
// excludeId skips the film being edited, so it does not count as its own duplicate.
function findDuplicate(title, releaseYear, excludeId = null) {
  const sameYearFilms = db
    .prepare('SELECT id, title FROM films WHERE release_year = ?')
    .all(releaseYear);
  const wantedTitle = title.toLowerCase();

  return sameYearFilms.find(
    (film) => film.id !== excludeId && film.title.toLowerCase() === wantedTitle
  );
}

// GET /api/films - return films with optional ?watched=0|1 and ?sort=rating|year&order=asc|desc.
router.get('/', (req, res) => {
  const { watched, sort, order } = req.query;

  if (watched !== undefined && !ALLOWED_WATCHED.has(watched)) {
    return res
      .status(400)
      .json({ error: 'Invalid watched filter. Allowed values: 0, 1.' });
  }

  if (sort !== undefined && !Object.hasOwn(SORT_COLUMNS, sort)) {
    return res
      .status(400)
      .json({ error: 'Invalid sort field. Allowed values: rating, year.' });
  }

  if (order !== undefined && !Object.hasOwn(SORT_ORDERS, order)) {
    return res
      .status(400)
      .json({ error: 'Invalid sort order. Allowed values: asc, desc.' });
  }

  const conditions = [];
  const params = [];

  if (watched !== undefined) {
    conditions.push('watched = ?');
    params.push(Number(watched));
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const direction = order ? SORT_ORDERS[order] : 'DESC';
  let orderByClause = `ORDER BY id ${direction}`;

  if (sort) {
    const column = SORT_COLUMNS[sort];
    const nullsRule = sort === 'rating' ? ' NULLS LAST' : '';
    orderByClause = `ORDER BY ${column} ${direction}${nullsRule}, id DESC`;
  }

  const sql = `SELECT * FROM films ${whereClause} ${orderByClause}`;
  const films = db.prepare(sql).all(...params);

  res.json(films);
});

// GET /api/films/:id - return one film, or 404 if it does not exist.
router.get('/:id', (req, res) => {
  // If :id is not a number (e.g. "abc"), the query finds nothing and we answer 404.
  const film = db.prepare('SELECT * FROM films WHERE id = ?').get(req.params.id);

  if (!film) {
    return res.status(404).json({ error: 'Film not found.' });
  }

  res.json(film);
});

// POST /api/films - validate input, reject duplicates, and add a new film.
router.post('/', (req, res) => {
  const { errors, values } = validateFilm(req.body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  if (findDuplicate(values.title, values.release_year)) {
    return res
      .status(409)
      .json({ error: 'This film is already on your list.' });
  }

  const result = db
    .prepare(
      'INSERT INTO films (title, release_year, genre, notes) VALUES (?, ?, ?, ?)'
    )
    .run(values.title, values.release_year, values.genre, values.notes);

  const created = db
    .prepare('SELECT * FROM films WHERE id = ?')
    .get(result.lastInsertRowid);

  res.status(201).json(created);
});

// PUT /api/films/:id - update an existing film's details.
router.put('/:id', (req, res) => {
  const existing = db
    .prepare('SELECT * FROM films WHERE id = ?')
    .get(req.params.id);

  if (!existing) {
    return res.status(404).json({ error: 'Film not found.' });
  }

  const { errors, values } = validateFilm(req.body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  if (findDuplicate(values.title, values.release_year, existing.id)) {
    return res
      .status(409)
      .json({ error: 'This film is already on your list.' });
  }

  db.prepare(
    `UPDATE films
     SET title = ?, release_year = ?, genre = ?, notes = ?
     WHERE id = ?`
  ).run(
    values.title,
    values.release_year,
    values.genre,
    values.notes,
    existing.id
  );

  const updated = db
    .prepare('SELECT * FROM films WHERE id = ?')
    .get(existing.id);

  res.json(updated);
});

// Sets watched to 1 or 0 for the film in the URL and answers with the updated film.
// Used by the two routes below, which only differ in the value they set.
function setWatched(req, res, watched) {
  const film = db.prepare('SELECT * FROM films WHERE id = ?').get(req.params.id);

  if (!film) {
    return res.status(404).json({ error: 'Film not found.' });
  }

  db.prepare('UPDATE films SET watched = ? WHERE id = ?').run(watched, film.id);

  const updated = db
    .prepare('SELECT * FROM films WHERE id = ?')
    .get(film.id);

  res.json(updated);
}

// PATCH /api/films/:id/watched - mark a film as watched.
router.patch('/:id/watched', (req, res) => setWatched(req, res, 1));

// PATCH /api/films/:id/unwatched - move a film back to the to-watch list.
// Rating and review stay, because they are allowed on unwatched films too.
router.patch('/:id/unwatched', (req, res) => setWatched(req, res, 0));

// PATCH /api/films/:id/rating - set the rating, the review, or both.
// Only the fields in the body change, so saving a review cannot overwrite
// the rating (and the other way round). Send null to clear a field.
router.patch('/:id/rating', (req, res) => {
  const film = db.prepare('SELECT * FROM films WHERE id = ?').get(req.params.id);

  if (!film) {
    return res.status(404).json({ error: 'Film not found.' });
  }

  const body = req.body || {};
  const hasRating = Object.hasOwn(body, 'rating');
  const hasReview = Object.hasOwn(body, 'review');

  if (!hasRating && !hasReview) {
    return res
      .status(400)
      .json({ error: 'Send a rating, a review, or both.' });
  }

  const { errors, values } = validateRating(body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  // A field that was not sent keeps its current value.
  const newRating = hasRating ? values.rating : film.rating;
  const newReview = hasReview ? values.review : film.review;

  db.prepare('UPDATE films SET rating = ?, review = ? WHERE id = ?').run(
    newRating,
    newReview,
    film.id
  );

  const updated = db
    .prepare('SELECT * FROM films WHERE id = ?')
    .get(film.id);

  res.json(updated);
});

// DELETE /api/films/:id - delete a film by id, or 404 if it does not exist.
router.delete('/:id', (req, res) => {
  const result = db
    .prepare('DELETE FROM films WHERE id = ?')
    .run(req.params.id);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Film not found.' });
  }

  res.status(204).send();
});

module.exports = router;
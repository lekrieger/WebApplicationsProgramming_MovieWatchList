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
function findDuplicate(title, releaseYear, excludeId = null) {
  if (excludeId !== null) {
    return db
      .prepare(
        'SELECT id FROM films WHERE LOWER(title) = LOWER(?) AND release_year = ? AND id != ?'
      )
      .get(title, releaseYear, excludeId);
  }

  return db
    .prepare(
      'SELECT id FROM films WHERE LOWER(title) = LOWER(?) AND release_year = ?'
    )
    .get(title, releaseYear);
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

// PATCH /api/films/:id/rating - set or update a film's rating and optional review.
router.patch('/:id/rating', (req, res) => {
  const film = db.prepare('SELECT * FROM films WHERE id = ?').get(req.params.id);

  if (!film) {
    return res.status(404).json({ error: 'Film not found.' });
  }

  const { errors, values } = validateRating(req.body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  db.prepare('UPDATE films SET rating = ?, review = ? WHERE id = ?').run(
    values.rating,
    values.review,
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
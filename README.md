# Movie Watch List

A web application built by Leon and Dennis for the Web Applications Programming seminar at Romanian-American University (Project 6).

## What the app does

Movie Watch List is a personal list of films you want to see and films you have already seen.

- Add films by hand with a title, a release year, and optionally a genre and notes. There is no movie database behind the app; you type everything in yourself.
- The To-watch list shows all films you have not watched yet, newest first.
- On a film's detail page you can mark it as watched, which moves it to the Watched list. If you clicked by mistake, "Mark as unwatched" moves it back.
- Rate any film from 1 to 5 stars and write a short review of up to 300 characters, before or after watching it.
- The Watched list shows each film's stars and can be sorted by rating or release year, ascending or descending.
- Films can be edited and deleted. Before deleting, the app asks you to confirm.
- A film with the same title (upper and lower case don't matter) and the same release year can't be added twice.

Everything is saved in a SQLite database on the server, so your list is still there after a page refresh or a server restart.

The app works on laptops and phones. On narrow screens the navigation, cards and forms rearrange so they are easy to tap.

## Tech stack

| Part | Technology |
|------|------------|
| Backend | Node.js with Express 5 |
| Database | SQLite through `better-sqlite3` |
| Frontend | Static HTML pages, plain CSS, vanilla JavaScript that talks to the API with `fetch` |

No frontend framework and no CSS framework.

## Requirements

- [Node.js](https://nodejs.org/) **22 or newer** (needed by `better-sqlite3`). Check with `node -v`.
- npm, which comes with Node.js.

## Getting started

```bash
# 1. Get the code
git clone https://github.com/lekrieger/WebApplicationsProgramming_MovieWatchList.git
cd WebApplicationsProgramming_MovieWatchList

# 2. Install the dependencies
npm install

# 3. Optional: add six example films
npm run seed

# 4. Start the server
npm start
```

Then open **http://localhost:3000** in your browser.

`npm install` needs no C++ build tools: `better-sqlite3` comes with ready-made binaries, and the `.npmrc` file in the project tells npm not to compile it.

The server runs on port 3000. To use another port, set the `PORT` environment variable, for example `PORT=4000 npm start` (macOS/Linux, Git Bash) or `$env:PORT=4000; npm start` (PowerShell).

Stop the server with `Ctrl + C`.

### Example films

`npm run seed` adds six example films: three on the to-watch list (one of them already rated) and three watched films with ratings and reviews. It only adds example films that are not on the list yet, so running it twice does not create duplicates. It never changes or deletes films you added yourself. To start over with only the example films, see [Resetting the data](#resetting-the-data).

## Data persistence

All films, ratings and reviews are stored in one SQLite file on the server: `data/films.db`. The browser keeps no copy of its own (no `localStorage`); every page loads the list from the server with `fetch`, and every change is written to the file straight away.

That means your data:

- is still there after a page refresh, after closing the browser, and after stopping and restarting the server (`Ctrl + C`, then `npm start`),
- is the same in every browser on the computer, because they all talk to the same server,
- stays on your computer. The `data/` folder is in `.gitignore`, so the database is never committed and everyone who clones the project starts with their own empty list.

The file and the `data/` folder are created automatically the first time the server or the seed script runs.

To keep a backup, stop the server and copy `data/films.db` somewhere else. Copy it back to restore it.

We checked this in the browser: we added, edited, rated, reviewed, marked as watched and unwatched, and deleted films, then refreshed the page and restarted the server. Everything was still there.

### Resetting the data

`npm run seed` alone does not reset anything, because it only adds missing example films. To start over:

1. Stop the server (`Ctrl + C`). On Windows the file cannot be deleted while the server is using it.
2. Delete the file `data/films.db`.
3. Optional: run `npm run seed` to add the six example films again.
4. Start the server with `npm start`. If you skipped step 3, the lists are empty.

## Pages

| Page | File | What you can do |
|------|------|-----------------|
| To watch | `index.html` | See all films you have not watched yet. Click a title to open it. |
| Watched | `watched.html` | See watched films with their stars. Sort by rating or release year, ascending or descending. |
| Add / Edit film | `film-form.html` | Add a new film. With `?id=` in the address, the same form edits an existing film. |
| Film detail | `film.html?id=` | See all details, rate with stars, write a review, mark as watched or unwatched, edit, delete. |

All pages share one navigation bar and one stylesheet.

## Form validation

Every form checks its input twice: in the browser, so you see mistakes right away, and on the server, which is the real protection. Errors appear next to the field they belong to.

| Field | Rule |
|-------|------|
| Title | Required, at most 100 characters |
| Release year | Required, a whole number from 1888 to 5 years after the current year |
| Genre | Optional, at most 50 characters |
| Notes | Optional, at most 500 characters |
| Rating | Empty or a whole number from 1 to 5 |
| Review | Optional, at most 300 characters |

Spaces at the start and end of text fields are removed before saving.

## API

The frontend uses this JSON API. You can also call it directly, for example with `curl` or Postman.

| Method | Path | What it does | Success | Errors |
|--------|------|--------------|---------|--------|
| GET | `/api/films` | List films (see query options below) | 200 | 400 |
| GET | `/api/films/:id` | Get one film | 200 | 404 |
| POST | `/api/films` | Add a film | 201 | 400, 409 |
| PUT | `/api/films/:id` | Edit title, release year, genre and notes | 200 | 400, 404, 409 |
| PATCH | `/api/films/:id/watched` | Mark as watched | 200 | 404 |
| PATCH | `/api/films/:id/unwatched` | Mark as unwatched | 200 | 404 |
| PATCH | `/api/films/:id/rating` | Set the rating, the review, or both | 200 | 400, 404 |
| DELETE | `/api/films/:id` | Delete a film | 204 | 404 |

**Query options for `GET /api/films`** (all optional):

| Option | Values | Meaning |
|--------|--------|---------|
| `watched` | `0` or `1` | Only unwatched (`0`) or only watched (`1`) films |
| `sort` | `rating` or `year` | Sort by rating or by release year. Without it, the newest added film comes first. |
| `order` | `asc` or `desc` | Ascending or descending (default `desc`) |

Any other value gives a 400 error. Films without a rating are listed last when sorting by rating.

**Request bodies**

```jsonc
// POST /api/films and PUT /api/films/:id
{ "title": "Arrival", "release_year": 2016, "genre": "Sci-Fi", "notes": "Watch with subtitles" }

// PATCH /api/films/:id/rating – send one field or both.
// A field you leave out keeps its current value; null clears it.
{ "rating": 4, "review": "Quiet, clever and moving." }
```

**A film as the API returns it**

```json
{
  "id": 1,
  "title": "Arrival",
  "release_year": 2016,
  "genre": "Sci-Fi",
  "notes": "Watch with subtitles",
  "watched": 0,
  "rating": 4,
  "review": "Quiet, clever and moving.",
  "created_at": "2026-12-04 10:15:00"
}
```

`watched` is `0` (not watched) or `1` (watched). `rating`, `review`, `genre` and `notes` can be `null`.

**Errors**

Validation errors (400) name the field, so the form can show each message next to it:

```json
{ "errors": { "title": "Title is required.", "release_year": "Release year must be between 1888 and 2031." } }
```

All other errors have a single message, for example:

```json
{ "error": "This film is already on your list." }
```

| Status | When |
|--------|------|
| 400 | Invalid input, invalid query option, or invalid JSON |
| 404 | The film or the API route does not exist |
| 409 | A film with the same title and release year is already on the list |
| 413 | The request body is larger than 100 KB |
| 500 | Unexpected server error (details are only written to the server log) |

## Folder structure

```
.
├── server.js            Express app: JSON parsing, static files, routes, error handling
├── db.js                Opens the SQLite database and creates the films table
├── seed.js              Adds the example films (npm run seed)
├── validation.js        Server-side rules for film, rating and review data
├── routes/
│   └── films.js         All /api/films endpoints
├── public/              Everything the browser loads
│   ├── index.html       To-watch list
│   ├── watched.html     Watched list with sorting
│   ├── film-form.html   Add / Edit film form
│   ├── film.html        Film detail page
│   ├── css/
│   │   └── style.css    One stylesheet for all pages
│   └── js/
│       ├── api.js         One fetch helper with error handling, used by every page
│       ├── validation.js  Browser copy of the validation rules
│       ├── to-watch.js    To-watch page
│       ├── watched.js     Watched page and sorting
│       ├── film-form.js   Add / Edit form
│       ├── film.js        Detail page: rating, review, watched status, delete
│       └── stars.js       Clickable 1–5 star rating
├── data/                SQLite database file films.db (created automatically, not in git)
├── docs/                Project plan and team notes
├── package.json         Dependencies and the npm start / npm run seed scripts
├── .npmrc               Makes npm install use better-sqlite3's ready-made binaries
└── LICENSE              MIT License
```

## How input is kept safe

- Against SQL injection, every value goes into SQL as a `?` placeholder and is never pasted into the query text. The sort column and order can only come from a fixed list.
- Against HTML injection (XSS), film data is put on the page with `textContent`, never `innerHTML`, so a title like `<script>` shows up as plain text.
- When something goes wrong, the browser only gets a short message. Stack traces and database errors stay in the server log.

## License

MIT, see [LICENSE](LICENSE).

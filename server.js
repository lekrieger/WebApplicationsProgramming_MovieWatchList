// Express server for the Movie Watch List.
const express = require('express');
const path = require('path');

// Loading db.js opens the database and creates the films table.
require('./db');

const app = express();

// The port can be set with the PORT environment variable; the default is 3000.
const PORT = process.env.PORT || 3000;

// Parse incoming JSON request bodies for POST/PUT/PATCH endpoints.
app.use(express.json());

// Serve static HTML, CSS, and JS files from the public folder.
app.use(express.static(path.join(__dirname, 'public')));

// All film endpoints live under /api/films.
app.use('/api/films', require('./routes/films'));

// Return JSON 404 for unknown API routes instead of Express's default HTML page.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Messages for client errors that Express or express.json() can raise.
const CLIENT_ERROR_MESSAGES = {
  'entity.parse.failed': 'Invalid JSON in request body.',
  'entity.too.large': 'Request body is too large.',
};

// Global error handler: always answers with JSON.
// Errors caused by the request (status 400-499, e.g. broken JSON, a body over
// 100 KB, a malformed URL) keep their status. Everything else is a server bug:
// it is logged here and the browser only gets a generic 500 message.
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode;

  if (status >= 400 && status < 500) {
    const message = CLIENT_ERROR_MESSAGES[err.type] || 'Bad request.';
    return res.status(status).json({ error: message });
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
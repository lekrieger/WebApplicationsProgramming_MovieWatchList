// Express server for the Movie Watch List.
const express = require('express');
const path = require('path');

// Loading db.js opens the database and creates the films table.
require('./db');

const app = express();

// Render sets PORT when hosting; locally we fall back to 3000.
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

// Global error handler: log errors and return a JSON response.
app.use((err, req, res, next) => {
  console.error(err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body.' });
  }

  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
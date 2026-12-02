// One helper for every request to the Express API.
//
// Usage on a page (load this file with a <script> tag before the page's own script):
//
//   try {
//     const films = await apiRequest('GET', '/api/films?watched=0');
//   } catch (err) {
//     // err.message      -> text that is safe to show to the user
//     // err.status       -> HTTP status (400, 404, 409, 500) or 0 if the server was unreachable
//     // err.fieldErrors  -> { field: "message" } for validation errors, otherwise {}
//   }

class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

// Sends a request and returns the parsed JSON, or null when there is no body (204).
// Throws an ApiError for network problems and for every non-2xx response.
async function apiRequest(method, path, body) {
  const options = { method, headers: {} };

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(path, options);
  } catch (networkError) {
    // fetch only rejects when the request never reached the server.
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  // 204 No Content (successful delete) has no body to parse.
  let data = null;
  if (response.status !== 204) {
    try {
      data = await response.json();
    } catch (parseError) {
      // The body was not JSON, so data stays null and the fallback message below is used.
    }
  }

  if (!response.ok) {
    const fieldErrors = (data && data.errors) || {};
    const hasFieldErrors = Object.keys(fieldErrors).length > 0;
    const fallback = hasFieldErrors
      ? 'Please fix the errors in the form.'
      : 'Something went wrong. Please try again.';
    const message = (data && data.error) || fallback;
    throw new ApiError(message, response.status, fieldErrors);
  }

  return data;
}

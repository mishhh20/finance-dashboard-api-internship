/**
 * Custom operational error class that carries an HTTP status code.
 * Setting expose=true signals the error handler to forward the message to the client.
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error';
    this.expose = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Wraps an async route handler and forwards any rejection to Express's next().
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { AppError, asyncHandler };

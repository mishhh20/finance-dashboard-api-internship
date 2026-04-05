const jwt = require('jsonwebtoken');
const { AppError } = require('../utils/AppError');

/**
 * JWT authentication middleware.
 * Reads the Bearer token from the Authorization header,
 * verifies it, and attaches the decoded payload to req.user.
 */
const authenticate = (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('No token provided. Include a Bearer token in the Authorization header.', 401));
  }

  const token = header.slice(7);

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Your session has expired. Please sign in again.'
        : 'Token is invalid or has been tampered with.';
    return next(new AppError(message, 401));
  }
};

/**
 * Role-based access control middleware factory.
 * Pass one or more role names to restrict access.
 * Example: authorize('admin', 'analyst')
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication is required before authorisation.', 401));
  }

  if (!roles.includes(req.user.roleName)) {
    return next(
      new AppError(
        `Permission denied. This action requires the ${roles.join(' or ')} role.`,
        403
      )
    );
  }

  return next();
};

/**
 * Request validation middleware using Joi schemas.
 * Validates either req.body (default) or req.query.
 */
const validate = (schema, source = 'body') => (req, res, next) => {
  const input = source === 'query' ? req.query : req.body;

  const { error, value } = schema.validate(input, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const detail = error.details.map((d) => d.message).join('; ');
    return next(new AppError(`Validation failed: ${detail}`, 400));
  }

  if (source === 'query') req.query = value;
  else req.body = value;

  return next();
};

/**
 * Global error handler — must be registered last via app.use().
 *
 * Handles:
 *  1. Sequelize constraint/validation errors → 4xx responses
 *  2. Operational AppError instances → forwarded as-is
 *  3. Unknown errors in production → safe generic message
 *  4. Unknown errors in development → full error details + stack
 */
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err.name === 'SequelizeUniqueConstraintError') {
    const field = err.errors?.[0]?.path ?? 'field';
    return res.status(409).json({
      status: 'fail',
      message: `A record with this ${field} already exists.`,
    });
  }

  if (err.name === 'SequelizeValidationError') {
    const detail = err.errors.map((e) => e.message).join('; ');
    return res.status(400).json({
      status: 'fail',
      message: `Database validation failed: ${detail}`,
    });
  }

  const statusCode = err.statusCode ?? 500;
  const isOperational = err.expose === true;
  const isDev = process.env.NODE_ENV === 'development';

  let message;
  if (isOperational) {
    message = err.message;
  } else if (isDev) {
    console.error('[Unexpected error]', err);
    message = err.message;
  } else {
    console.error('[Unexpected error]', err);
    message = 'Something went wrong on our end. Please try again later.';
  }

  const body = {
    status: statusCode >= 500 ? 'error' : 'fail',
    message,
  };

  if (isDev && err.stack) body.stack = err.stack;

  return res.status(statusCode).json(body);
};

module.exports = { authenticate, authorize, validate, errorHandler };

import { ApiError } from '../utils/helpers.js';

export function notFound(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong. Please try again.';
  let errors = err.errors;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid record identifier.';
  } else if (err.name === 'ValidationError') {
    statusCode = 422;
    errors = Object.values(err.errors).map((item) => ({ field: item.path, message: item.message }));
    message = errors[0]?.message || 'Validation failed.';
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message = `This ${field} is already in use.`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session has expired. Please log in again.';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON in the request body.';
  }

  if (statusCode >= 500) {
    console.error('[RentEase API error]', err);
  }

  const body = { message };
  if (errors) body.errors = errors;
  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) body.stack = err.stack;

  res.status(statusCode).json(body);
}

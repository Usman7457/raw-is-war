const multer = require('multer');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message:
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Uploaded file exceeds the 5 MB size limit.'
          : err.message,
    });
  }

  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique identifier or slug already exists.',
    });
  }

  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Referenced record does not exist or cannot be removed while linked.',
    });
  }

  if (err.code === '22P02' || err.code === '23514') {
    return res.status(400).json({
      success: false,
      message: 'Invalid data format or constraint violation.',
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[API Error]', err);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500 && process.env.NODE_ENV === 'production'
        ? 'An unexpected server error occurred.'
        : err.message || 'An unexpected server error occurred.',
  });
}

module.exports = { notFoundHandler, errorHandler };

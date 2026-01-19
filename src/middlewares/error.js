const env = require('../config/env')

function notFound(req, res, next) {
  res.status(404).json({ success: false, error: { message: 'Not found' } })
}

function errorHandler(err, req, res, next) {
  const status = typeof err.statusCode === 'number' ? err.statusCode : 500
  const payload = {
    success: false,
    error: {
      message: err.message || 'Internal server error'
    }
  }

  if (err.details) payload.error.details = err.details
  if (env.NODE_ENV !== 'production' && err.stack) payload.error.stack = err.stack

  res.status(status).json(payload)
}

module.exports = { notFound, errorHandler }

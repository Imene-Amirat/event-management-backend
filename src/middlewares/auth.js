const jwt = require('jsonwebtoken')
const env = require('../config/env')
const ApiError = require('../utils/ApiError')
const User = require('../models/User')

async function authRequired(req, res, next) {
  const header = req.headers.authorization || ''
  const [type, token] = header.split(' ')

  if (type !== 'Bearer' || !token) {
    return next(new ApiError(401, 'Unauthorized'))
  }

  let payload
  try {
    payload = jwt.verify(token, env.JWT_SECRET)
  } catch (e) {
    return next(new ApiError(401, 'Unauthorized'))
  }

  const user = await User.findById(payload.sub).select('_id name email role')
  if (!user) {
    return next(new ApiError(401, 'Unauthorized'))
  }

  req.user = { id: String(user._id), name: user.name, email: user.email, role: user.role }
  next()
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) return next(new ApiError(401, 'Unauthorized'))
    if (!roles.includes(req.user.role)) return next(new ApiError(403, 'Forbidden'))
    next()
  }
}

module.exports = { authRequired, requireRole }

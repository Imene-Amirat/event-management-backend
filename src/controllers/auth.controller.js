const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const env = require('../config/env')
const ApiError = require('../utils/ApiError')
const asyncHandler = require('../utils/asyncHandler')
const User = require('../models/User')

function signToken(user) {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: String(user._id),
    expiresIn: env.JWT_EXPIRES_IN
  })
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.validated.body
  const existing = await User.findOne({ email: email.toLowerCase() })
  if (existing) throw new ApiError(409, 'Email already in use')

  const passwordHash = await bcrypt.hash(password, 12)
  const user = await User.create({ name, email: email.toLowerCase(), passwordHash, role: role || 'attendee' })

  const token = signToken(user)
  res.status(201).json({ success: true, data: { token, user: { id: String(user._id), name: user.name, email: user.email, role: user.role } } })
})

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash')
  if (!user) throw new ApiError(401, 'Invalid credentials')

  const ok = await user.verifyPassword(password)
  if (!ok) throw new ApiError(401, 'Invalid credentials')

  const token = signToken(user)
  res.json({ success: true, data: { token, user: { id: String(user._id), name: user.name, email: user.email, role: user.role } } })
})

const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } })
})

module.exports = { register, login, me }

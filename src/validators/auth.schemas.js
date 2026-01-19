const { z } = require('./common')

const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(80),
    email: z.string().email().max(255),
    password: z.string().min(8).max(128),
    role: z.enum(['attendee', 'organizer']).optional()
  })
})

const loginSchema = z.object({
  body: z.object({
    email: z.string().email().max(255),
    password: z.string().min(8).max(128)
  })
})

module.exports = { registerSchema, loginSchema }

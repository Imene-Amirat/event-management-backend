const express = require('express')
const authRoutes = require('./auth.routes')
const eventRoutes = require('./events.routes')
const meRoutes = require('./me.routes')

const router = express.Router()

router.get('/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }))

router.use('/auth', authRoutes)
router.use('/events', eventRoutes)
router.use('/me', meRoutes)

module.exports = router

const express = require('express')
const { authRequired } = require('../middlewares/auth')
const regs = require('../controllers/registrations.controller')

const router = express.Router()

router.get('/registrations', authRequired, regs.myRegistrations)

module.exports = router

const express = require('express')
const validate = require('../middlewares/validate')
const { authRequired } = require('../middlewares/auth')
const { registerSchema, loginSchema } = require('../validators/auth.schemas')
const controller = require('../controllers/auth.controller')

const router = express.Router()

router.post('/register', validate(registerSchema), controller.register)
router.post('/login', validate(loginSchema), controller.login)
router.get('/me', authRequired, controller.me)

module.exports = router

const express = require('express')
const validate = require('../middlewares/validate')
const { authRequired, requireRole } = require('../middlewares/auth')
const events = require('../controllers/events.controller')
const regs = require('../controllers/registrations.controller')
const { createEventSchema, updateEventSchema, eventIdSchema, listEventsSchema } = require('../validators/event.schemas')
const { eventIdSchema: regEventIdSchema, checkInSchema } = require('../validators/registration.schemas')

const router = express.Router()

router.get('/', validate(listEventsSchema), events.listEvents)
router.get('/:eventId', validate(eventIdSchema), events.getEvent)
router.post('/', authRequired, requireRole(['organizer', 'admin']), validate(createEventSchema), events.createEvent)
router.patch('/:eventId', authRequired, validate(updateEventSchema), events.updateEvent)
router.delete('/:eventId', authRequired, validate(eventIdSchema), events.deleteEvent)

router.post('/:eventId/register', authRequired, validate(regEventIdSchema), regs.registerToEvent)
router.post('/:eventId/cancel', authRequired, validate(regEventIdSchema), regs.cancelRegistration)
router.get('/:eventId/participants', authRequired, validate(regEventIdSchema), regs.listParticipants)
router.patch('/:eventId/participants/:userId/check-in', authRequired, validate(checkInSchema), regs.checkInParticipant)

module.exports = router

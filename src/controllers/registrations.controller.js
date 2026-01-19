const ApiError = require('../utils/ApiError')
const asyncHandler = require('../utils/asyncHandler')
const Event = require('../models/Event')
const Registration = require('../models/Registration')

const registerToEvent = asyncHandler(async (req, res) => {
  const { eventId } = req.validated.params
  const userId = req.user.id

  const event = await Event.findById(eventId)
  if (!event) throw new ApiError(404, 'Event not found')
  if (event.status !== 'published') throw new ApiError(409, 'Event is not open for registration')
  if (event.endAt <= new Date()) throw new ApiError(409, 'Event is already finished')

  const existing = await Registration.findOne({ event: event._id, user: userId })

  const tryTakeSpot = async () => {
    const updatedEvent = await Event.findOneAndUpdate(
      { _id: event._id, spotsTaken: { $lt: event.capacity }, status: 'published' },
      { $inc: { spotsTaken: 1 } },
      { new: true }
    )
    if (!updatedEvent) throw new ApiError(409, 'Event is full')
  }

  if (existing) {
    if (existing.status !== 'cancelled') throw new ApiError(409, 'Already registered')
    await tryTakeSpot()
    existing.status = 'registered'
    existing.checkedInAt = undefined
    await existing.save()
    return res.status(201).json({ success: true, data: { registration: { id: String(existing._id) } } })
  }

  await tryTakeSpot()

  try {
    const reg = await Registration.create({ event: event._id, user: userId })
    return res.status(201).json({ success: true, data: { registration: { id: String(reg._id) } } })
  } catch (e) {
    await Event.updateOne({ _id: event._id, spotsTaken: { $gt: 0 } }, { $inc: { spotsTaken: -1 } })
    throw new ApiError(409, 'Already registered')
  }
})

const cancelRegistration = asyncHandler(async (req, res) => {
  const { eventId } = req.validated.params
  const userId = req.user.id

  const reg = await Registration.findOne({ event: eventId, user: userId })
  if (!reg) throw new ApiError(404, 'Registration not found')
  if (reg.status === 'cancelled') return res.json({ success: true, data: { registration: { id: String(reg._id), status: reg.status } } })
  if (reg.status === 'checked_in') throw new ApiError(409, 'Cannot cancel after check-in')

  reg.status = 'cancelled'
  await reg.save()
  await Event.updateOne({ _id: eventId, spotsTaken: { $gt: 0 } }, { $inc: { spotsTaken: -1 } })

  res.json({ success: true, data: { registration: { id: String(reg._id), status: reg.status } } })
})

const listParticipants = asyncHandler(async (req, res) => {
  const { eventId } = req.validated.params

  const event = await Event.findById(eventId)
  if (!event) throw new ApiError(404, 'Event not found')

  const isOwner = String(event.organizer) === req.user.id
  const isAdmin = req.user.role === 'admin'
  if (!isOwner && !isAdmin) throw new ApiError(403, 'Forbidden')

  const regs = await Registration.find({ event: event._id, status: { $ne: 'cancelled' } })
    .populate('user', '_id name email role')
    .sort({ createdAt: -1 })
    .lean()

  const counts = regs.reduce(
    (acc, r) => {
      acc.total += 1
      if (r.status === 'registered') acc.registered += 1
      if (r.status === 'checked_in') acc.checkedIn += 1
      return acc
    },
    { total: 0, registered: 0, checkedIn: 0 }
  )

  res.json({
    success: true,
    data: {
      event: { id: String(event._id), title: event.title, capacity: event.capacity, spotsTaken: event.spotsTaken, status: event.status },
      counts,
      participants: regs.map(r => ({
        id: String(r._id),
        status: r.status,
        checkedInAt: r.checkedInAt || null,
        registeredAt: r.createdAt,
        user: r.user ? { id: String(r.user._id), name: r.user.name, email: r.user.email, role: r.user.role } : null
      }))
    }
  })
})

const checkInParticipant = asyncHandler(async (req, res) => {
  const { eventId, userId } = req.validated.params

  const event = await Event.findById(eventId)
  if (!event) throw new ApiError(404, 'Event not found')

  const isOwner = String(event.organizer) === req.user.id
  const isAdmin = req.user.role === 'admin'
  if (!isOwner && !isAdmin) throw new ApiError(403, 'Forbidden')

  const reg = await Registration.findOne({ event: eventId, user: userId })
  if (!reg) throw new ApiError(404, 'Registration not found')
  if (reg.status === 'cancelled') throw new ApiError(409, 'Registration is cancelled')
  if (reg.status === 'checked_in') return res.json({ success: true, data: { registration: { id: String(reg._id), status: reg.status, checkedInAt: reg.checkedInAt } } })

  reg.status = 'checked_in'
  reg.checkedInAt = new Date()
  await reg.save()

  res.json({ success: true, data: { registration: { id: String(reg._id), status: reg.status, checkedInAt: reg.checkedInAt } } })
})

const myRegistrations = asyncHandler(async (req, res) => {
  const regs = await Registration.find({ user: req.user.id })
    .populate('event', '_id title startAt endAt location type status')
    .sort({ createdAt: -1 })
    .lean()

  res.json({
    success: true,
    data: {
      items: regs.map(r => ({
        id: String(r._id),
        status: r.status,
        checkedInAt: r.checkedInAt || null,
        createdAt: r.createdAt,
        event: r.event
          ? {
              id: String(r.event._id),
              title: r.event.title,
              type: r.event.type,
              location: r.event.location,
              startAt: r.event.startAt,
              endAt: r.event.endAt,
              status: r.event.status
            }
          : null
      }))
    }
  })
})

module.exports = { registerToEvent, cancelRegistration, listParticipants, checkInParticipant, myRegistrations }

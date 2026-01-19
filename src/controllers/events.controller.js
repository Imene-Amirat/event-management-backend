const ApiError = require('../utils/ApiError')
const asyncHandler = require('../utils/asyncHandler')
const Event = require('../models/Event')
const Registration = require('../models/Registration')

function ensureLocation(location) {
  if (location.mode === 'online') {
    if (!location.url) throw new ApiError(422, 'location.url is required for online events')
  }
  if (location.mode === 'in_person') {
    if (!location.address) throw new ApiError(422, 'location.address is required for in_person events')
  }
}

const listEvents = asyncHandler(async (req, res) => {
  const { q, type, tag, startFrom, startTo, status, page, limit, sort } = req.validated.query

  const filter = {}
  if (type) filter.type = type
  if (status) filter.status = status
  if (tag) filter.tags = tag
  if (startFrom || startTo) {
    filter.startAt = {}
    if (startFrom) filter.startAt.$gte = new Date(startFrom)
    if (startTo) filter.startAt.$lte = new Date(startTo)
  }
  if (q) filter.$text = { $search: q }

  const skip = (page - 1) * limit

  let mongoSort
  if (q && sort === 'startAt') {
    mongoSort = { score: { $meta: 'textScore' }, startAt: 1 }
  } else {
    const map = {
      startAt: { startAt: 1 },
      '-startAt': { startAt: -1 },
      createdAt: { createdAt: 1 },
      '-createdAt': { createdAt: -1 }
    }
    mongoSort = map[sort] || { startAt: 1 }
  }

  const [items, total] = await Promise.all([
    Event.find(filter)
      .sort(mongoSort)
      .skip(skip)
      .limit(limit)
      .populate('organizer', '_id name email role')
      .lean(),
    Event.countDocuments(filter)
  ])

  res.json({
    success: true,
    data: {
      items: items.map(e => ({
        id: String(e._id),
        title: e.title,
        description: e.description,
        type: e.type,
        location: e.location,
        startAt: e.startAt,
        endAt: e.endAt,
        capacity: e.capacity,
        spotsTaken: e.spotsTaken,
        tags: e.tags,
        status: e.status,
        organizer: e.organizer
          ? { id: String(e.organizer._id), name: e.organizer.name, email: e.organizer.email, role: e.organizer.role }
          : null,
        createdAt: e.createdAt,
        updatedAt: e.updatedAt
      })),
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  })
})

const getEvent = asyncHandler(async (req, res) => {
  const { eventId } = req.validated.params
  const event = await Event.findById(eventId).populate('organizer', '_id name email role')
  if (!event) throw new ApiError(404, 'Event not found')

  res.json({
    success: true,
    data: {
      event: {
        id: String(event._id),
        title: event.title,
        description: event.description,
        type: event.type,
        location: event.location,
        startAt: event.startAt,
        endAt: event.endAt,
        capacity: event.capacity,
        spotsTaken: event.spotsTaken,
        tags: event.tags,
        status: event.status,
        organizer: event.organizer
          ? {
              id: String(event.organizer._id),
              name: event.organizer.name,
              email: event.organizer.email,
              role: event.organizer.role
            }
          : null,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt
      }
    }
  })
})

const createEvent = asyncHandler(async (req, res) => {
  const { title, description, type, location, startAt, endAt, capacity, tags, status } = req.validated.body

  ensureLocation(location)
  const start = new Date(startAt)
  const end = new Date(endAt)
  if (!(start instanceof Date) || isNaN(start.valueOf())) throw new ApiError(422, 'Invalid startAt')
  if (!(end instanceof Date) || isNaN(end.valueOf())) throw new ApiError(422, 'Invalid endAt')
  if (end <= start) throw new ApiError(422, 'endAt must be after startAt')

  const event = await Event.create({
    title,
    description,
    type: type || 'meetup',
    location,
    startAt: start,
    endAt: end,
    capacity,
    tags: tags || [],
    status: status || 'published',
    organizer: req.user.id
  })

  res.status(201).json({ success: true, data: { event: { id: String(event._id) } } })
})

const updateEvent = asyncHandler(async (req, res) => {
  const { eventId } = req.validated.params
  const patch = req.validated.body

  const event = await Event.findById(eventId)
  if (!event) throw new ApiError(404, 'Event not found')

  const isOwner = String(event.organizer) === req.user.id
  const isAdmin = req.user.role === 'admin'
  if (!isOwner && !isAdmin) throw new ApiError(403, 'Forbidden')

  if (patch.location) ensureLocation(patch.location)

  if (patch.startAt || patch.endAt) {
    const start = patch.startAt ? new Date(patch.startAt) : event.startAt
    const end = patch.endAt ? new Date(patch.endAt) : event.endAt
    if (end <= start) throw new ApiError(422, 'endAt must be after startAt')
    event.startAt = start
    event.endAt = end
  }

  if (typeof patch.capacity === 'number') {
    if (patch.capacity < event.spotsTaken) throw new ApiError(409, 'capacity cannot be less than spotsTaken')
    event.capacity = patch.capacity
  }

  if (patch.title) event.title = patch.title
  if (patch.description) event.description = patch.description
  if (patch.type) event.type = patch.type
  if (patch.location) event.location = patch.location
  if (patch.tags) event.tags = patch.tags
  if (patch.status) event.status = patch.status

  await event.save()

  res.json({ success: true, data: { event: { id: String(event._id) } } })
})

const deleteEvent = asyncHandler(async (req, res) => {
  const { eventId } = req.validated.params
  const event = await Event.findById(eventId)
  if (!event) throw new ApiError(404, 'Event not found')

  const isOwner = String(event.organizer) === req.user.id
  const isAdmin = req.user.role === 'admin'
  if (!isOwner && !isAdmin) throw new ApiError(403, 'Forbidden')

  await Promise.all([Registration.deleteMany({ event: event._id }), Event.deleteOne({ _id: event._id })])

  res.status(204).send()
})

module.exports = { listEvents, getEvent, createEvent, updateEvent, deleteEvent }

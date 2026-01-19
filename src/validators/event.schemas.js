const { z, objectId } = require('./common')

const location = z.object({
  mode: z.enum(['online', 'in_person']),
  address: z.string().min(2).max(200).optional(),
  url: z.string().url().max(500).optional()
})

const createEventSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(120),
    description: z.string().min(10).max(5000),
    type: z.enum(['conference', 'meetup', 'workshop', 'webinar', 'other']).optional(),
    location,
    startAt: z.string().datetime(),
    endAt: z.string().datetime(),
    capacity: z.number().int().positive(),
    tags: z.array(z.string().min(1).max(40)).max(25).optional(),
    status: z.enum(['draft', 'published', 'cancelled']).optional()
  })
})

const updateEventSchema = z.object({
  params: z.object({ eventId: objectId }),
  body: z.object({
    title: z.string().min(3).max(120).optional(),
    description: z.string().min(10).max(5000).optional(),
    type: z.enum(['conference', 'meetup', 'workshop', 'webinar', 'other']).optional(),
    location: location.optional(),
    startAt: z.string().datetime().optional(),
    endAt: z.string().datetime().optional(),
    capacity: z.number().int().positive().optional(),
    tags: z.array(z.string().min(1).max(40)).max(25).optional(),
    status: z.enum(['draft', 'published', 'cancelled']).optional()
  })
})

const eventIdSchema = z.object({
  params: z.object({ eventId: objectId })
})

const listEventsSchema = z.object({
  query: z.object({
    q: z.string().max(200).optional(),
    type: z.enum(['conference', 'meetup', 'workshop', 'webinar', 'other']).optional(),
    tag: z.string().max(40).optional(),
    startFrom: z.string().datetime().optional(),
    startTo: z.string().datetime().optional(),
    status: z.enum(['draft', 'published', 'cancelled']).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    sort: z.enum(['startAt', '-startAt', 'createdAt', '-createdAt']).default('startAt')
  }).default({})
})

module.exports = { createEventSchema, updateEventSchema, eventIdSchema, listEventsSchema }

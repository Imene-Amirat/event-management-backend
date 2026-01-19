const { z, objectId } = require('./common')

const eventIdSchema = z.object({
  params: z.object({ eventId: objectId })
})

const checkInSchema = z.object({
  params: z.object({ eventId: objectId, userId: objectId })
})

module.exports = { eventIdSchema, checkInSchema }

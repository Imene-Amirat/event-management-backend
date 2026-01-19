const mongoose = require('mongoose')

const locationSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['online', 'in_person'], required: true },
    address: { type: String, trim: true },
    url: { type: String, trim: true }
  },
  { _id: false }
)

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    type: { type: String, enum: ['conference', 'meetup', 'workshop', 'webinar', 'other'], default: 'meetup' },
    location: { type: locationSchema, required: true },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    capacity: { type: Number, required: true, min: 1 },
    spotsTaken: { type: Number, default: 0, min: 0 },
    tags: { type: [String], default: [] },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['draft', 'published', 'cancelled'], default: 'published' }
  },
  { timestamps: true }
)

eventSchema.index({ startAt: 1 })
eventSchema.index({ title: 'text', description: 'text', tags: 'text' })

module.exports = mongoose.model('Event', eventSchema)

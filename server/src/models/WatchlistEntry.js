import mongoose from 'mongoose'

const watchlistEntrySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    movie: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true, index: true },
    status: {
      type: String,
      enum: ['planned', 'watching', 'watched'],
      default: 'planned',
      index: true,
    },
    rating: { type: Number, min: 1, max: 10 },
    notes: { type: String, maxlength: 1000, default: '' },
    watchedAt: { type: Date },
  },
  { timestamps: true },
)

watchlistEntrySchema.index({ user: 1, movie: 1 }, { unique: true })

export default mongoose.model('WatchlistEntry', watchlistEntrySchema, 'watchlists')

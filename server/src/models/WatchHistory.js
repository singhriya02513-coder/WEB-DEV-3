import mongoose from 'mongoose'

const watchHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    movie: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true, index: true },
    watchedAt: { type: Date, default: Date.now, index: true },
    progressMinutes: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
)

watchHistorySchema.index({ user: 1, watchedAt: -1 })

export default mongoose.model('WatchHistory', watchHistorySchema)

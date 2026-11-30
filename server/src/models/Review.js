import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    movie: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 10 },
    title: { type: String, trim: true, maxlength: 120, default: '' },
    body: { type: String, required: true, trim: true, maxlength: 4000 },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['visible', 'hidden'], default: 'visible', index: true },
  },
  { timestamps: true },
)

reviewSchema.index({ user: 1, movie: 1 }, { unique: true })
reviewSchema.index({ movie: 1, createdAt: -1 })

reviewSchema.virtual('likeCount').get(function likeCount() {
  return this.likes?.length ?? 0
})

reviewSchema.set('toJSON', { virtuals: true })

export default mongoose.model('Review', reviewSchema)

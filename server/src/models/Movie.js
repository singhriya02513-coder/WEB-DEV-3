import mongoose from 'mongoose'

const castSchema = new mongoose.Schema(
  {
    tmdbId: Number,
    name: String,
    character: String,
    profilePath: String,
    order: Number,
  },
  { _id: false },
)

const movieSchema = new mongoose.Schema(
  {
    tmdbId: { type: Number, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    originalTitle: { type: String, default: '' },
    overview: { type: String, default: '' },
    tagline: { type: String, default: '' },
    posterPath: { type: String, default: '' },
    backdropPath: { type: String, default: '' },
    releaseDate: { type: Date },
    year: { type: Number, index: true },
    runtime: { type: Number, default: 0 },
    voteAverage: { type: Number, default: 0, min: 0, max: 10 },
    voteCount: { type: Number, default: 0 },
    popularity: { type: Number, default: 0 },
    language: { type: String, default: 'en', index: true },
    adult: { type: Boolean, default: false },
    genres: { type: [String], default: [], index: true },
    genreIds: { type: [Number], default: [] },
    keywords: { type: [String], default: [] },
    moods: { type: [String], default: [] },
    cast: { type: [castSchema], default: [] },
    director: { type: String, default: '' },
    trailerKey: { type: String, default: '' },
  },
  { timestamps: true },
)

movieSchema.index({ title: 'text', overview: 'text', keywords: 'text' })
movieSchema.index({ voteAverage: -1, popularity: -1 })

movieSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.__v
    return ret
  },
})

export default mongoose.model('Movie', movieSchema)

import Movie from '../models/Movie.js'
import Review from '../models/Review.js'
import WatchlistEntry from '../models/WatchlistEntry.js'
import { genresForMood, normalizeMood } from './moods.js'

export const WEIGHTS = {
  genre: 0.4,
  rating: 0.25,
  keywords: 0.2,
  language: 0.1,
  year: 0.05,
}

const CURRENT_YEAR = new Date().getFullYear()

const clamp01 = (value) => Math.max(0, Math.min(1, value))

function topEntries(counts, limit) {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key]) => key)
}

async function buildProfile(user) {
  const [entries, reviews] = await Promise.all([
    WatchlistEntry.find({ user: user._id })
      .populate('movie')
      .lean(),
    Review.find({ user: user._id, status: 'visible' }).populate('movie').lean(),
  ])

  const liked = new Map()
  const rated = []
  const seenIds = new Set()

  for (const entry of entries) {
    if (!entry.movie) continue
    seenIds.add(String(entry.movie._id))
    if (entry.rating) rated.push(entry.rating)
    if ((entry.rating ?? 0) >= 7) liked.set(String(entry.movie._id), { movie: entry.movie, rating: entry.rating })
  }

  for (const review of reviews) {
    if (!review.movie) continue
    seenIds.add(String(review.movie._id))
    rated.push(review.rating)
    if (review.rating >= 7) liked.set(String(review.movie._id), { movie: review.movie, rating: review.rating })
  }

  const likedList = [...liked.values()]
  const genreCounts = new Map()
  const keywordCounts = new Map()
  const languageCounts = new Map()
  const yearTotal = { sum: 0, count: 0 }

  for (const { movie } of likedList) {
    for (const genre of movie.genres || []) genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1)
    for (const keyword of movie.keywords || []) keywordCounts.set(keyword, (keywordCounts.get(keyword) || 0) + 1)
    if (movie.language) languageCounts.set(movie.language, (languageCounts.get(movie.language) || 0) + 1)
    if (movie.year) {
      yearTotal.sum += movie.year
      yearTotal.count += 1
    }
  }

  for (const genre of user.preferences?.favoriteGenres || []) {
    genreCounts.set(genre, (genreCounts.get(genre) || 0) + 2)
  }

  const topGenres = topEntries(genreCounts, 8)
  const preferredLanguages = new Set([
    ...(user.preferences?.preferredLanguages || []),
    ...topEntries(languageCounts, 2),
  ])
  if (preferredLanguages.size === 0) preferredLanguages.add('en')

  const likedRatings = likedList.map((item) => item.rating).filter(Boolean)
  const targetRating = likedRatings.length
    ? likedRatings.reduce((sum, value) => sum + value, 0) / likedRatings.length
    : rated.length
      ? rated.reduce((sum, value) => sum + value, 0) / rated.length
      : 7.5

  return {
    likedCount: likedList.length,
    genreCounts,
    topGenres,
    keywordSet: new Set(topEntries(keywordCounts, 40)),
    preferredLanguages,
    targetRating,
    targetYear: yearTotal.count ? Math.round(yearTotal.sum / yearTotal.count) : CURRENT_YEAR - 5,
    dislikedGenres: new Set(user.preferences?.dislikedGenres || []),
    seenIds,
    hasSignal: likedList.length > 0 || topGenres.length > 0,
  }
}

function scoreCandidate(movie, profile, mood) {
  const movieGenres = movie.genres || []

  const genreUnion = new Set([...movieGenres, ...profile.topGenres])
  const genreMatched = movieGenres.filter((genre) => profile.topGenres.includes(genre)).length
  const genreScore = genreUnion.size ? genreMatched / genreUnion.size : 0

  const ratingScore = clamp01(1 - Math.abs((movie.voteAverage || 0) - profile.targetRating) / 10)

  const keywords = movie.keywords || []
  const keywordMatched = keywords.filter((keyword) => profile.keywordSet.has(keyword)).length
  const keywordScore = clamp01(keywordMatched / 4)

  const languageScore = profile.preferredLanguages.has(movie.language) ? 1 : 0

  const yearScore =
    movie.year && profile.targetYear
      ? clamp01(1 - Math.abs(movie.year - profile.targetYear) / 40)
      : 0.5

  const breakdown = {
    genre: genreScore * WEIGHTS.genre,
    rating: ratingScore * WEIGHTS.rating,
    keywords: keywordScore * WEIGHTS.keywords,
    language: languageScore * WEIGHTS.language,
    year: yearScore * WEIGHTS.year,
  }

  let score = Object.values(breakdown).reduce((sum, value) => sum + value, 0)

  if (mood && (movie.moods || []).includes(mood)) score += 0.1
  if (movieGenres.some((genre) => profile.dislikedGenres.has(genre))) score *= 0.2

  return {
    score: Number(score.toFixed(4)),
    breakdown: Object.fromEntries(
      Object.entries(breakdown).map(([key, value]) => [key, Number(value.toFixed(4))]),
    ),
  }
}

function toResult(movie, score, breakdown) {
  return {
    id: movie._id,
    tmdbId: movie.tmdbId,
    title: movie.title,
    overview: movie.overview,
    posterPath: movie.posterPath,
    backdropPath: movie.backdropPath,
    year: movie.year,
    voteAverage: movie.voteAverage,
    language: movie.language,
    genres: movie.genres,
    moods: movie.moods,
    score,
    breakdown,
  }
}

function coldStart(limit) {
  return Movie.find({})
    .sort({ voteAverage: -1, popularity: -1 })
    .limit(Math.max(limit, 40))
    .lean()
    .then((movies) =>
      movies
        .map((movie) => ({
          ...movie,
          _coldScore:
            (movie.voteAverage || 0) * 0.7 +
            Math.log10((movie.voteCount || 0) + 1) * 0.5 +
            Math.log10((movie.popularity || 0) + 1) * 0.3,
        }))
        .sort((a, b) => b._coldScore - a._coldScore)
        .slice(0, limit)
        .map((movie) => ({ ...toResult(movie, Number(movie._coldScore.toFixed(4)), null), coldStart: true })),
    )
}

export async function recommendForUser(user, { mood, limit = 20 } = {}) {
  const profile = await buildProfile(user)

  if (!profile.hasSignal) {
    return { coldStart: true, profile: { topGenres: [], targetRating: profile.targetRating }, items: await coldStart(limit) }
  }

  const normalizedMood = mood ? normalizeMood(mood) : ''
  const moodGenres = normalizedMood ? genresForMood(normalizedMood) : []

  const filter = { _id: { $nin: [...profile.seenIds] } }
  if (moodGenres.length) {
    filter.$or = [{ genres: { $in: moodGenres } }, { moods: normalizedMood }]
  }

  const candidates = await Movie.find(filter)
    .sort({ popularity: -1 })
    .limit(400)
    .lean()

  const items = candidates
    .map((movie) => {
      const { score, breakdown } = scoreCandidate(movie, profile, normalizedMood)
      return toResult(movie, score, breakdown)
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)

  return {
    coldStart: false,
    mood: normalizedMood || null,
    moodGenres,
    profile: {
      topGenres: profile.topGenres,
      preferredLanguages: [...profile.preferredLanguages],
      targetRating: Number(profile.targetRating.toFixed(2)),
      targetYear: profile.targetYear,
    },
    items,
  }
}

export async function recommendSimilar(baseMovie, { limit = 15 } = {}) {
  const baseGenres = baseMovie.genres || []
  const baseKeywords = baseMovie.keywords || []

  const candidates = await Movie.find({
    _id: { $ne: baseMovie._id },
    $or: [
      { genres: { $in: baseGenres } },
      { keywords: { $in: baseKeywords } },
      { language: baseMovie.language },
    ],
  })
    .sort({ popularity: -1 })
    .limit(300)
    .lean()

  const items = candidates
    .map((movie) => {
      const genres = movie.genres || []
      const union = new Set([...genres, ...baseGenres])
      const genreMatched = genres.filter((genre) => baseGenres.includes(genre)).length
      const genreScore = union.size ? genreMatched / union.size : 0

      const keywords = movie.keywords || []
      const keywordMatched = keywords.filter((keyword) => baseKeywords.includes(keyword)).length
      const keywordScore = clamp01(keywordMatched / 4)

      const languageScore = movie.language === baseMovie.language ? 1 : 0
      const yearScore =
        movie.year && baseMovie.year ? clamp01(1 - Math.abs(movie.year - baseMovie.year) / 20) : 0.5
      const ratingScore = clamp01(1 - Math.abs((movie.voteAverage || 0) - (baseMovie.voteAverage || 0)) / 10)

      const score =
        genreScore * 0.45 + keywordScore * 0.3 + languageScore * 0.1 + yearScore * 0.1 + ratingScore * 0.05

      return toResult(
        movie,
        Number(score.toFixed(4)),
        {
          genre: Number((genreScore * 0.45).toFixed(4)),
          keywords: Number((keywordScore * 0.3).toFixed(4)),
          language: Number((languageScore * 0.1).toFixed(4)),
          year: Number((yearScore * 0.1).toFixed(4)),
          rating: Number((ratingScore * 0.05).toFixed(4)),
        },
      )
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)

  return { base: toResult(baseMovie, 1, null), items }
}

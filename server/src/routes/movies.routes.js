import { Router } from 'express'
import { z } from 'zod'
import Movie from '../models/Movie.js'
import { resolveMovie } from '../utils/movie.js'
import { notFound } from '../utils/httpError.js'
import { recommendSimilar } from '../services/recommendation.js'
import {
  discoverByGenres,
  getMovieDetails,
  getMovieList,
  getTrending,
  searchMovies,
  syncMovie,
} from '../services/tmdb.js'

const router = Router()

const pageSchema = z.coerce.number().int().min(1).max(20).default(1)

router.get('/trending', async (req, res) => {
  const page = pageSchema.parse(req.query.page ?? 1)
  res.json(await getTrending(page))
})

router.get('/popular', async (req, res) => {
  const page = pageSchema.parse(req.query.page ?? 1)
  res.json(await getMovieList('popular', page))
})

router.get('/upcoming', async (req, res) => {
  const page = pageSchema.parse(req.query.page ?? 1)
  res.json(await getMovieList('upcoming', page))
})

router.get('/now-playing', async (req, res) => {
  const page = pageSchema.parse(req.query.page ?? 1)
  res.json(await getMovieList('now_playing', page))
})

router.get('/top-rated', async (req, res) => {
  const page = pageSchema.parse(req.query.page ?? 1)
  res.json(await getMovieList('top_rated', page))
})

router.get('/search', async (req, res) => {
  const query = z.string().trim().min(1).max(120).parse(req.query.q ?? '')
  const page = pageSchema.parse(req.query.page ?? 1)
  res.json(await searchMovies(query, page))
})

router.get('/genre/:genreId', async (req, res) => {
  const genreId = z.coerce.number().int().positive().parse(req.params.genreId)
  const page = pageSchema.parse(req.query.page ?? 1)
  res.json(await discoverByGenres([genreId], { page }))
})

router.get('/db', async (req, res) => {
  const page = pageSchema.parse(req.query.page ?? 1)
  const limit = z.coerce.number().int().min(1).max(100).default(20).parse(req.query.limit ?? 20)
  const filter = {}
  if (req.query.genre) filter.genres = req.query.genre
  if (req.query.mood) filter.moods = String(req.query.mood).toLowerCase()
  if (req.query.language) filter.language = req.query.language

  const [items, total] = await Promise.all([
    Movie.find(filter)
      .sort({ popularity: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Movie.countDocuments(filter),
  ])

  res.json({ page, limit, total, totalPages: Math.ceil(total / limit), results: items })
})

router.get('/:id/similar', async (req, res) => {
  let base = await resolveMovie(req.params.id)

  if (!base) {
    const tmdbId = Number(req.params.id)
    if (!Number.isFinite(tmdbId)) throw notFound('Movie not found')
    base = await syncMovie(tmdbId)
  }

  res.json(await recommendSimilar(base))
})

router.get('/:id', async (req, res) => {
  let movie = await resolveMovie(req.params.id)

  if (!movie) {
    const tmdbId = Number(req.params.id)
    if (!Number.isFinite(tmdbId)) throw notFound('Movie not found')
    movie = await syncMovie(tmdbId)
    return res.json({ movie })
  }

  if (!movie.cast?.length || !movie.trailerKey) {
    try {
      movie = (await syncMovie(movie.tmdbId)) ?? movie
    } catch {
      // Keep the stored copy if TMDB is unavailable.
    }
  }

  res.json({ movie })
})

export default router

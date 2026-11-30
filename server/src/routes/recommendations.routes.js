import { Router } from 'express'
import { z } from 'zod'
import { protect } from '../middleware/auth.js'
import { notFound } from '../utils/httpError.js'
import { resolveOrSyncMovie } from '../utils/movie.js'
import { recommendForUser, recommendSimilar, WEIGHTS } from '../services/recommendation.js'

const router = Router()

router.use(protect)

router.get('/weights', (req, res) => {
  res.json({ weights: WEIGHTS })
})

router.get('/', async (req, res) => {
  const mood = req.query.mood ? String(req.query.mood) : undefined
  const limit = z.coerce.number().int().min(1).max(50).default(20).parse(req.query.limit ?? 20)

  const result = await recommendForUser(req.user, { mood, limit })
  res.json({ weights: WEIGHTS, ...result })
})

router.get('/similar/:movieId', async (req, res) => {
  const base = await resolveOrSyncMovie(req.params.movieId)
  if (!base) throw notFound('Movie not found')

  res.json(await recommendSimilar(base))
})

export default router

import { Router } from 'express'
import { z } from 'zod'
import WatchlistEntry from '../models/WatchlistEntry.js'
import WatchHistory from '../models/WatchHistory.js'
import { protect } from '../middleware/auth.js'
import { badRequest, notFound } from '../utils/httpError.js'
import { resolveOrSyncMovie } from '../utils/movie.js'

const router = Router()

router.use(protect)

const addSchema = z.object({
  movieId: z.string().min(1),
  status: z.enum(['planned', 'watching', 'watched']).default('planned'),
  rating: z.number().int().min(1).max(10).optional(),
  notes: z.string().max(1000).optional(),
})

const updateSchema = z.object({
  status: z.enum(['planned', 'watching', 'watched']).optional(),
  rating: z.number().int().min(1).max(10).nullable().optional(),
  notes: z.string().max(1000).optional(),
})

router.get('/', async (req, res) => {
  const filter = { user: req.user._id }
  if (req.query.status) filter.status = req.query.status

  const items = await WatchlistEntry.find(filter)
    .populate('movie')
    .sort({ updatedAt: -1 })

  res.json({ items })
})

router.post('/', async (req, res) => {
  const data = addSchema.parse(req.body)
  const movie = await resolveOrSyncMovie(data.movieId)
  if (!movie) throw badRequest('Movie could not be resolved. Provide a saved movie id or a TMDB id.')

  const entry = await WatchlistEntry.findOneAndUpdate(
    { user: req.user._id, movie: movie._id },
    {
      $set: {
        status: data.status,
        ...(data.rating ? { rating: data.rating } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(data.status === 'watched' ? { watchedAt: new Date() } : {}),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).populate('movie')

  res.status(201).json({ item: entry })
})

router.patch('/:id', async (req, res) => {
  const data = updateSchema.parse(req.body)

  const $set = {}
  const $unset = {}

  if (data.status !== undefined) $set.status = data.status
  if (data.notes !== undefined) $set.notes = data.notes
  if (data.rating === null) $unset.rating = 1
  else if (data.rating !== undefined) $set.rating = data.rating
  if (data.status === 'watched') $set.watchedAt = new Date()

  const update = {}
  if (Object.keys($set).length) update.$set = $set
  if (Object.keys($unset).length) update.$unset = $unset

  const entry = await WatchlistEntry.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    update,
    { new: true },
  ).populate('movie')

  if (!entry) throw notFound('Watchlist item not found')

  res.json({ item: entry })
})

router.delete('/:id', async (req, res) => {
  const entry = await WatchlistEntry.findOneAndDelete({ _id: req.params.id, user: req.user._id })
  if (!entry) throw notFound('Watchlist item not found')
  res.status(204).end()
})

router.get('/history', async (req, res) => {
  const items = await WatchHistory.find({ user: req.user._id })
    .populate('movie')
    .sort({ watchedAt: -1 })
    .limit(100)

  res.json({ items })
})

router.post('/history', async (req, res) => {
  const data = z
    .object({
      movieId: z.string().min(1),
      progressMinutes: z.number().min(0).optional(),
    })
    .parse(req.body)

  const movie = await resolveOrSyncMovie(data.movieId)
  if (!movie) throw badRequest('Movie could not be resolved')

  const entry = await WatchHistory.create({
    user: req.user._id,
    movie: movie._id,
    progressMinutes: data.progressMinutes || 0,
  })

  res.status(201).json({ item: entry })
})

router.delete('/history/:id', async (req, res) => {
  const entry = await WatchHistory.findOneAndDelete({ _id: req.params.id, user: req.user._id })
  if (!entry) throw notFound('History item not found')
  res.status(204).end()
})

export default router

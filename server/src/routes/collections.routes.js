import { Router } from 'express'
import { z } from 'zod'
import Collection from '../models/Collection.js'
import { protect } from '../middleware/auth.js'
import { badRequest, notFound } from '../utils/httpError.js'
import { resolveOrSyncMovie } from '../utils/movie.js'

const router = Router()

router.use(protect)

const createSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional(),
  isPublic: z.boolean().optional(),
})

router.get('/', async (req, res) => {
  const items = await Collection.find({ owner: req.user._id }).populate('movies').sort({ createdAt: -1 })
  res.json({ items })
})

router.post('/', async (req, res) => {
  const data = createSchema.parse(req.body)
  const collection = await Collection.create({ ...data, owner: req.user._id })
  res.status(201).json({ collection })
})

router.patch('/:id', async (req, res) => {
  const data = createSchema.partial().parse(req.body)
  const collection = await Collection.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $set: data },
    { new: true },
  )
  if (!collection) throw notFound('Collection not found')
  res.json({ collection })
})

router.delete('/:id', async (req, res) => {
  const collection = await Collection.findOneAndDelete({ _id: req.params.id, owner: req.user._id })
  if (!collection) throw notFound('Collection not found')
  res.status(204).end()
})

router.post('/:id/movies', async (req, res) => {
  const data = z.object({ movieId: z.string().min(1) }).parse(req.body)

  const movie = await resolveOrSyncMovie(data.movieId)
  if (!movie) throw badRequest('Movie could not be resolved')

  const collection = await Collection.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $addToSet: { movies: movie._id } },
    { new: true },
  ).populate('movies')

  if (!collection) throw notFound('Collection not found')
  res.json({ collection })
})

router.delete('/:id/movies/:movieId', async (req, res) => {
  const collection = await Collection.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $pull: { movies: req.params.movieId } },
    { new: true },
  ).populate('movies')

  if (!collection) throw notFound('Collection not found')
  res.json({ collection })
})

export default router

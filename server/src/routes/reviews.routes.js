import { Router } from 'express'
import { z } from 'zod'
import Review from '../models/Review.js'
import Report from '../models/Report.js'
import { optionalAuth, protect } from '../middleware/auth.js'
import { badRequest, forbidden, notFound } from '../utils/httpError.js'
import { resolveOrSyncMovie } from '../utils/movie.js'

const router = Router()

const reviewBodySchema = z.object({
  rating: z.number().int().min(1).max(10),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().min(1).max(4000),
})

function present(review, userId) {
  const obj = review.toJSON()
  const likes = obj.likes || []
  delete obj.likes
  return {
    ...obj,
    likeCount: likes.length,
    liked: userId ? likes.some((id) => String(id) === String(userId)) : false,
  }
}

router.get('/movie/:movieId', optionalAuth, async (req, res) => {
  const movie = await resolveOrSyncMovie(req.params.movieId)
  if (!movie) throw notFound('Movie not found')

  const reviews = await Review.find({ movie: movie._id, status: 'visible' })
    .populate('user', 'name avatarUrl')
    .sort({ createdAt: -1 })

  res.json({
    movieId: movie._id,
    count: reviews.length,
    items: reviews.map((review) => present(review, req.user?._id)),
  })
})

router.post('/movie/:movieId', protect, async (req, res) => {
  const data = reviewBodySchema.parse(req.body)
  const movie = await resolveOrSyncMovie(req.params.movieId)
  if (!movie) throw notFound('Movie not found')

  const review = await Review.create({
    user: req.user._id,
    movie: movie._id,
    rating: data.rating,
    title: data.title || '',
    body: data.body,
  })

  await review.populate('user', 'name avatarUrl')
  res.status(201).json({ review: present(review, req.user._id) })
})

router.patch('/:id', protect, async (req, res) => {
  const data = reviewBodySchema.partial().parse(req.body)

  const review = await Review.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: data },
    { new: true },
  ).populate('user', 'name avatarUrl')

  if (!review) throw notFound('Review not found')

  res.json({ review: present(review, req.user._id) })
})

router.delete('/:id', protect, async (req, res) => {
  const filter = { _id: req.params.id }
  if (req.user.role !== 'admin') filter.user = req.user._id

  const review = await Review.findOneAndDelete(filter)
  if (!review) throw notFound('Review not found')

  res.status(204).end()
})

router.post('/:id/like', protect, async (req, res) => {
  const review = await Review.findById(req.params.id)
  if (!review || review.status !== 'visible') throw notFound('Review not found')

  const index = review.likes.findIndex((id) => id.equals(req.user._id))
  if (index >= 0) review.likes.splice(index, 1)
  else review.likes.push(req.user._id)

  await review.save()
  res.json({ liked: index < 0, likeCount: review.likes.length })
})

router.post('/:id/report', protect, async (req, res) => {
  const data = z
    .object({
      reason: z.string().trim().min(3).max(200),
      details: z.string().trim().max(1000).optional(),
    })
    .parse(req.body)

  const review = await Review.findById(req.params.id)
  if (!review) throw notFound('Review not found')
  if (review.user.equals(req.user._id)) throw badRequest('You cannot report your own review')

  const report = await Report.create({
    reporter: req.user._id,
    targetType: 'review',
    targetId: review._id,
    reason: data.reason,
    details: data.details || '',
  })

  res.status(201).json({ report })
})

export default router

import { Router } from 'express'
import { z } from 'zod'
import User from '../models/User.js'
import Movie from '../models/Movie.js'
import Review from '../models/Review.js'
import Report from '../models/Report.js'
import WatchlistEntry from '../models/WatchlistEntry.js'
import { adminOnly, protect } from '../middleware/auth.js'
import { badRequest, notFound } from '../utils/httpError.js'
import { getMovieList, getTrending, syncMovieList } from '../services/tmdb.js'

const router = Router()

router.use(protect, adminOnly)

router.get('/users', async (req, res) => {
  const page = z.coerce.number().int().min(1).default(1).parse(req.query.page ?? 1)
  const limit = z.coerce.number().int().min(1).max(100).default(20).parse(req.query.limit ?? 20)
  const search = String(req.query.q || '').trim()

  const filter = search
    ? { $or: [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }] }
    : {}

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ])

  res.json({ page, limit, total, totalPages: Math.ceil(total / limit), items })
})

router.patch('/users/:id', async (req, res) => {
  const data = z
    .object({
      role: z.enum(['user', 'admin']).optional(),
      isActive: z.boolean().optional(),
    })
    .parse(req.body)

  if (String(req.params.id) === String(req.user._id) && data.role === 'user') {
    throw badRequest('You cannot remove your own admin role')
  }

  const user = await User.findByIdAndUpdate(req.params.id, { $set: data }, { new: true })
  if (!user) throw notFound('User not found')

  res.json({ user })
})

router.delete('/users/:id', async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw badRequest('You cannot delete your own account')

  const user = await User.findByIdAndDelete(req.params.id)
  if (!user) throw notFound('User not found')

  await Promise.all([
    WatchlistEntry.deleteMany({ user: user._id }),
    Review.deleteMany({ user: user._id }),
    Report.deleteMany({ reporter: user._id }),
  ])

  res.status(204).end()
})

router.get('/movies', async (req, res) => {
  const page = z.coerce.number().int().min(1).default(1).parse(req.query.page ?? 1)
  const limit = z.coerce.number().int().min(1).max(100).default(20).parse(req.query.limit ?? 20)
  const search = String(req.query.q || '').trim()
  const filter = search ? { title: new RegExp(search, 'i') } : {}

  const [items, total] = await Promise.all([
    Movie.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Movie.countDocuments(filter),
  ])

  res.json({ page, limit, total, totalPages: Math.ceil(total / limit), items })
})

router.delete('/movies/:id', async (req, res) => {
  const movie = await Movie.findByIdAndDelete(req.params.id)
  if (!movie) throw notFound('Movie not found')

  await Promise.all([
    WatchlistEntry.deleteMany({ movie: movie._id }),
    Review.deleteMany({ movie: movie._id }),
  ])

  res.status(204).end()
})

router.get('/reports', async (req, res) => {
  const status = String(req.query.status || '').trim()
  const filter = status ? { status } : {}

  const items = await Report.find(filter)
    .populate('reporter', 'name email')
    .sort({ createdAt: -1 })
    .limit(200)

  res.json({ items })
})

router.patch('/reports/:id', async (req, res) => {
  const data = z
    .object({
      status: z.enum(['open', 'resolved', 'dismissed']),
      resolutionNote: z.string().max(500).optional(),
    })
    .parse(req.body)

  const report = await Report.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        status: data.status,
        resolutionNote: data.resolutionNote || '',
        resolvedBy: req.user._id,
      },
    },
    { new: true },
  )

  if (!report) throw notFound('Report not found')

  if (data.status === 'resolved' && report.targetType === 'review') {
    await Review.findByIdAndUpdate(report.targetId, { $set: { status: 'hidden' } })
  }

  res.json({ report })
})

router.get('/analytics', async (req, res) => {
  const [users, movies, reviews, watchlistItems, openReports, ratingDist, topGenres] = await Promise.all([
    User.countDocuments({}),
    Movie.countDocuments({}),
    Review.countDocuments({ status: 'visible' }),
    WatchlistEntry.countDocuments({}),
    Report.countDocuments({ status: 'open' }),
    Review.aggregate([
      { $match: { status: 'visible' } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Movie.aggregate([
      { $unwind: '$genres' },
      {
        $group: {
          _id: '$genres',
          count: { $sum: 1 },
          avgRating: { $avg: '$voteAverage' },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
  ])

  res.json({
    totals: { users, movies, reviews, watchlistItems, openReports },
    ratingDistribution: ratingDist.map((row) => ({ rating: row._id, count: row.count })),
    topGenres: topGenres.map((row) => ({
      genre: row._id,
      count: row.count,
      avgRating: Number((row.avgRating || 0).toFixed(2)),
    })),
  })
})

router.post('/sync/trending', async (req, res) => {
  const pages = z.coerce.number().int().min(1).max(10).default(2).parse(req.body?.pages ?? 2)

  let synced = 0
  for (let page = 1; page <= pages; page += 1) {
    const trending = await getTrending(page)
    const saved = await syncMovieList(trending.results)
    synced += saved.length
  }

  for (let page = 1; page <= pages; page += 1) {
    const popular = await getMovieList('popular', page)
    const saved = await syncMovieList(popular.results)
    synced += saved.length
  }

  res.json({ synced })
})

export default router

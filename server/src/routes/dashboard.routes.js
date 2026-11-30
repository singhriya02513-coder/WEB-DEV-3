import { Router } from 'express'
import mongoose from 'mongoose'
import WatchlistEntry from '../models/WatchlistEntry.js'
import WatchHistory from '../models/WatchHistory.js'
import Review from '../models/Review.js'
import Collection from '../models/Collection.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.use(protect)

// Dashboard summary built with aggregation pipelines ($lookup = JOIN,
// $group + $avg = GROUP BY/AVG, $match = WHERE). This replaces the SQL view.
router.get('/', async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user._id)

  const [statusCounts, ratingStats, genreStats, topRated, recentHistory, recentReviews, collectionCount, historyCount] =
    await Promise.all([
      WatchlistEntry.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      WatchlistEntry.aggregate([
        { $match: { user: userId, rating: { $ne: null } } },
        {
          $group: {
            _id: null,
            avgRating: { $avg: '$rating' },
            ratedCount: { $sum: 1 },
            highestRating: { $max: '$rating' },
            lowestRating: { $min: '$rating' },
          },
        },
      ]),
      WatchlistEntry.aggregate([
        { $match: { user: userId } },
        { $lookup: { from: 'movies', localField: 'movie', foreignField: '_id', as: 'movie' } },
        { $unwind: '$movie' },
        { $unwind: '$movie.genres' },
        {
          $group: {
            _id: '$movie.genres',
            count: { $sum: 1 },
            avgRating: { $avg: '$rating' },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      WatchlistEntry.find({ user: userId, rating: { $ne: null } })
        .populate('movie')
        .sort({ rating: -1 })
        .limit(5),
      WatchHistory.find({ user: userId }).populate('movie').sort({ watchedAt: -1 }).limit(8),
      Review.find({ user: userId }).populate('movie', 'title posterPath').sort({ createdAt: -1 }).limit(5),
      Collection.countDocuments({ owner: userId }),
      WatchHistory.countDocuments({ user: userId }),
    ])

  const byStatus = { planned: 0, watching: 0, watched: 0 }
  for (const row of statusCounts) {
    if (row._id in byStatus) byStatus[row._id] = row.count
  }

  res.json({
    totals: {
      watchlist: byStatus.planned + byStatus.watching + byStatus.watched,
      byStatus,
      collections: collectionCount,
      history: historyCount,
    },
    ratings: ratingStats[0]
      ? {
          average: Number(ratingStats[0].avgRating.toFixed(2)),
          ratedCount: ratingStats[0].ratedCount,
          highest: ratingStats[0].highestRating,
          lowest: ratingStats[0].lowestRating,
        }
      : { average: 0, ratedCount: 0, highest: null, lowest: null },
    topGenres: genreStats.map((row) => ({
      genre: row._id,
      count: row.count,
      avgRating: row.avgRating ? Number(row.avgRating.toFixed(2)) : null,
    })),
    topRated,
    recentHistory,
    recentReviews,
  })
})

export default router

import { Router } from 'express'
import Genre from '../models/Genre.js'
import { slugify } from '../utils/slug.js'
import { getGenres } from '../services/tmdb.js'
import { MOOD_GENRES } from '../services/moods.js'

const router = Router()

router.get('/', async (req, res) => {
  let genres = []

  try {
    genres = await getGenres()

    await Genre.bulkWrite(
      genres.map((genre) => ({
        updateOne: {
          filter: { tmdbId: genre.id },
          update: { $set: { name: genre.name, slug: slugify(genre.name), tmdbId: genre.id } },
          upsert: true,
        },
      })),
      { ordered: false },
    )
  } catch {
    // TMDB unavailable: fall back to the genres stored in MongoDB.
    if (genres.length === 0) {
      const stored = await Genre.find({}).sort({ name: 1 })
      genres = stored.filter((genre) => genre.tmdbId).map((genre) => ({ id: genre.tmdbId, name: genre.name }))
    }
  }

  res.json({ genres })
})

router.get('/moods', (req, res) => {
  res.json({
    moods: Object.entries(MOOD_GENRES).map(([mood, genres]) => ({ mood, genres })),
  })
})

export default router

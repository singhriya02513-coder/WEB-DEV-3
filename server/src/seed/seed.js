import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import { env } from '../config/env.js'
import Genre from '../models/Genre.js'
import Movie from '../models/Movie.js'
import User from '../models/User.js'
import WatchlistEntry from '../models/WatchlistEntry.js'
import Review from '../models/Review.js'
import Report from '../models/Report.js'
import Collection from '../models/Collection.js'
import WatchHistory from '../models/WatchHistory.js'
import { slugify } from '../utils/slug.js'
import { moodsForGenres } from '../services/moods.js'
import { getTrending, syncMovieList } from '../services/tmdb.js'
import { GENRES } from './data/genres.js'
import { MOVIES } from './data/movies.js'

const fresh = process.argv.includes('--fresh')

async function clearAll() {
  await Promise.all([
    Genre.deleteMany({}),
    Movie.deleteMany({}),
    User.deleteMany({}),
    WatchlistEntry.deleteMany({}),
    Review.deleteMany({}),
    Report.deleteMany({}),
    Collection.deleteMany({}),
    WatchHistory.deleteMany({}),
  ])
}

async function seedGenres() {
  await Genre.bulkWrite(
    GENRES.map((genre) => ({
      updateOne: {
        filter: { tmdbId: genre.id },
        update: { $set: { name: genre.name, slug: slugify(genre.name), tmdbId: genre.id } },
        upsert: true,
      },
    })),
  )
  console.log(`Genres: ${GENRES.length}`)
}

async function seedMovies() {
  const ops = MOVIES.map((movie) => {
    const doc = { ...movie, moods: moodsForGenres(movie.genres) }
    return {
      updateOne: {
        filter: { tmdbId: movie.tmdbId },
        update: { $set: doc },
        upsert: true,
      },
    }
  })

  await Movie.bulkWrite(ops)
  console.log(`Movies: ${MOVIES.length}`)
}

async function upsertUser({ name, email, password, role, preferences }) {
  const existing = await User.findOne({ email })
  if (existing) {
    if (preferences) {
      existing.preferences = { ...existing.preferences?.toObject?.(), ...preferences }
      await existing.save()
    }
    return existing
  }

  const passwordHash = await bcrypt.hash(password, 12)
  return User.create({ name, email, passwordHash, role, preferences })
}

async function seedWatchlist(user, entries) {
  for (const entry of entries) {
    const movie = await Movie.findOne({ tmdbId: entry.tmdbId })
    if (!movie) continue

    await WatchlistEntry.findOneAndUpdate(
      { user: user._id, movie: movie._id },
      {
        $set: {
          status: entry.status || 'watched',
          ...(entry.rating ? { rating: entry.rating } : {}),
          ...(entry.status === 'watched' ? { watchedAt: new Date() } : {}),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
  }
}

async function seedReviews(user, entries) {
  for (const entry of entries) {
    const movie = await Movie.findOne({ tmdbId: entry.tmdbId })
    if (!movie) continue

    await Review.findOneAndUpdate(
      { user: user._id, movie: movie._id },
      {
        $set: {
          rating: entry.rating,
          title: entry.title || '',
          body: entry.body,
          status: 'visible',
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
  }
}

async function seedDemoActivity(demo, admin) {
  await seedWatchlist(demo, [
    { tmdbId: 900001, rating: 9 },
    { tmdbId: 900010, rating: 8 },
    { tmdbId: 900002, rating: 8 },
    { tmdbId: 900008, rating: 9 },
    { tmdbId: 900016, rating: 10 },
    { tmdbId: 900006, rating: 8 },
    { tmdbId: 900013, status: 'planned' },
    { tmdbId: 900015, status: 'planned' },
  ])

  await seedWatchlist(admin, [
    { tmdbId: 900005, rating: 6 },
    { tmdbId: 900012, rating: 9 },
  ])

  await seedReviews(demo, [
    {
      tmdbId: 900001,
      rating: 9,
      title: 'Neo-noir done right',
      body: 'The rain, the score, the slow reveal. This is the kind of thriller I want every weekend.',
    },
    {
      tmdbId: 900002,
      rating: 8,
      title: 'Quietly enormous',
      body: 'A space movie that is really about grief. The last twenty minutes are flawless.',
    },
    {
      tmdbId: 900008,
      rating: 9,
      title: 'Terrifyingly plausible',
      body: 'A smart AI story that never forgets the human at the center of it.',
    },
  ])

  await seedReviews(admin, [
    {
      tmdbId: 900016,
      rating: 9,
      title: 'A winter classic',
      body: 'Patient, cold, and deeply humane. The letter scene broke me.',
    },
  ])

  const collection = await Collection.findOneAndUpdate(
    { owner: demo._id, name: 'Rainy Night Thrillers' },
    {
      $set: {
        description: 'Moody, slow-burn movies for a stormy evening.',
        isPublic: true,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  )

  const thrillerIds = await Movie.find({ tmdbId: { $in: [900001, 900010, 900005] } }).distinct('_id')
  collection.movies = thrillerIds
  await collection.save()

  console.log('Demo activity: watchlist, reviews, collection')
}

async function syncTrendingIfConfigured() {
  if (!env.tmdbAccessToken && !env.tmdbApiKey) {
    console.log('TMDB not configured - skipped live trending sync (seed data is enough for dev).')
    return
  }

  try {
    const trending = await getTrending(1)
    await syncMovieList(trending.results)
    console.log(`TMDB: synced ${trending.results.length} trending movies`)
  } catch (error) {
    console.warn(`TMDB sync skipped: ${error.message}`)
  }
}

async function run() {
  await connectDB()
  console.log('MongoDB connected')

  if (fresh) {
    await clearAll()
    console.log('Cleared existing data (--fresh)')
  }

  await seedGenres()
  await seedMovies()

  const admin = await upsertUser({
    name: 'Admin',
    email: 'admin@cinematic.dev',
    password: 'Admin12345',
    role: 'admin',
    preferences: { favoriteGenres: ['Drama', 'Thriller'], preferredLanguages: ['en'] },
  })

  const demo = await upsertUser({
    name: 'Demo User',
    email: 'demo@cinematic.dev',
    password: 'Demo12345',
    role: 'user',
    preferences: {
      favoriteGenres: ['Thriller', 'Science Fiction', 'Drama'],
      preferredLanguages: ['en', 'hi'],
      favoriteMoods: ['thriller', 'sci-fi'],
    },
  })

  await seedDemoActivity(demo, admin)
  await syncTrendingIfConfigured()

  console.log('\nSeed complete. Demo accounts:')
  console.log('  admin@cinematic.dev / Admin12345 (admin)')
  console.log('  demo@cinematic.dev  / Demo12345  (user)')

  await mongoose.disconnect()
}

run().catch(async (error) => {
  console.error('Seed failed:', error)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})

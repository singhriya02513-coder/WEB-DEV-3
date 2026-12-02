import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import mongoose from 'mongoose'
import { env } from './config/env.js'
import authRoutes from './routes/auth.routes.js'
import genresRoutes from './routes/genres.routes.js'
import moviesRoutes from './routes/movies.routes.js'
import recommendationsRoutes from './routes/recommendations.routes.js'
import watchlistRoutes from './routes/watchlist.routes.js'
import collectionsRoutes from './routes/collections.routes.js'
import reviewsRoutes from './routes/reviews.routes.js'
import dashboardRoutes from './routes/dashboard.routes.js'
import adminRoutes from './routes/admin.routes.js'
import { errorHandler, notFoundHandler } from './middleware/error.js'

const app = express()

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

app.use(cors({ origin: env.clientOrigin, credentials: true }))
app.use(express.json({ limit: '1mb' }))
app.use(morgan('dev'))

app.get('/', (req, res) => {
  res.json({
    name: 'Cinematic API',
    status: 'ok',
    api: '/api',
    health: '/api/health',
  })
})

app.get('/api', (req, res) => {
  res.json({ name: 'Cinematic API', status: 'ok', health: '/api/health' })
})

app.get('/api/health', (req, res) => {
  const dbState = DB_STATES[mongoose.connection.readyState] || 'unknown'
  const dbConnected = mongoose.connection.readyState === 1
  const tmdbConfigured = Boolean(env.tmdbAccessToken || env.tmdbApiKey)
  const strict = req.query.strict === 'true'

  res.status(strict && !dbConnected ? 503 : 200).json({
    service: 'cinematic-api',
    status: dbConnected ? 'ok' : 'degraded',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    dependencies: {
      database: dbState,
      tmdb: tmdbConfigured ? 'configured' : 'seed-fallback',
    },
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/genres', genresRoutes)
app.use('/api/movies', moviesRoutes)
app.use('/api/recommendations', recommendationsRoutes)
app.use('/api/watchlist', watchlistRoutes)
app.use('/api/collections', collectionsRoutes)
app.use('/api/reviews', reviewsRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/admin', adminRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app

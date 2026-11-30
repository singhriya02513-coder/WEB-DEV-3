import mongoose from 'mongoose'
import Movie from '../models/Movie.js'
import { syncMovie } from '../services/tmdb.js'

export async function resolveMovie(id) {
  if (mongoose.isValidObjectId(id)) {
    const movie = await Movie.findById(id)
    if (movie) return movie
  }

  const tmdbId = Number(id)
  if (Number.isFinite(tmdbId)) return Movie.findOne({ tmdbId })

  return null
}

export async function resolveOrSyncMovie(id) {
  const local = await resolveMovie(id)
  if (local) return local

  const tmdbId = Number(id)
  if (!Number.isFinite(tmdbId)) return null

  try {
    return await syncMovie(tmdbId)
  } catch {
    return null
  }
}

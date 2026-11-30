import { env } from '../config/env.js'
import Movie from '../models/Movie.js'
import { HttpError } from '../utils/httpError.js'
import { moodsForGenres } from './moods.js'

let genreMapPromise = null

function assertConfigured() {
  if (!env.tmdbAccessToken && !env.tmdbApiKey) {
    throw new HttpError(503, 'TMDB is not configured. Set TMDB_API_KEY or TMDB_ACCESS_TOKEN.')
  }
}

async function tmdbFetch(path, params = {}) {
  assertConfigured()

  const url = new URL(`${env.tmdbBaseUrl}${path}`)
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, value)
    }
  }
  if (!env.tmdbAccessToken && env.tmdbApiKey) {
    url.searchParams.set('api_key', env.tmdbApiKey)
  }

  const headers = { accept: 'application/json' }
  if (env.tmdbAccessToken) headers.authorization = `Bearer ${env.tmdbAccessToken}`

  const response = await fetch(url, { headers })
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new HttpError(502, `TMDB request failed (${response.status})`, text.slice(0, 300))
  }
  return response.json()
}

export async function getGenreMap() {
  if (!genreMapPromise) {
    genreMapPromise = tmdbFetch('/genre/movie/list').then((data) => {
      const map = new Map()
      for (const genre of data.genres || []) map.set(genre.id, genre.name)
      return map
    })
  }
  return genreMapPromise
}

export async function getGenres() {
  const data = await tmdbFetch('/genre/movie/list')
  return data.genres || []
}

export function normalizeMovie(raw, genreMap = new Map(), details = null) {
  const source = details || raw
  const genreIds = source.genres?.map((g) => g.id) ?? raw.genre_ids ?? []
  const genres = source.genres?.map((g) => g.name) ?? genreIds.map((id) => genreMap.get(id)).filter(Boolean)

  const releaseDate = source.release_date || raw.release_date

  return {
    tmdbId: raw.id,
    title: source.title || source.name || raw.title || raw.name || 'Untitled',
    originalTitle: source.original_title || raw.original_title || '',
    overview: source.overview || raw.overview || '',
    tagline: source.tagline || '',
    posterPath: source.poster_path || raw.poster_path || '',
    backdropPath: source.backdrop_path || raw.backdrop_path || '',
    releaseDate: releaseDate ? new Date(releaseDate) : undefined,
    year: releaseDate ? Number(releaseDate.slice(0, 4)) : undefined,
    runtime: source.runtime || 0,
    voteAverage: Number(source.vote_average ?? raw.vote_average ?? 0),
    voteCount: Number(source.vote_count ?? raw.vote_count ?? 0),
    popularity: Number(source.popularity ?? raw.popularity ?? 0),
    language: source.original_language || raw.original_language || 'en',
    adult: Boolean(source.adult ?? raw.adult),
    genres,
    genreIds,
    keywords: details?.keywords?.keywords?.map((k) => k.name) ?? [],
    moods: moodsForGenres(genres),
    cast:
      details?.credits?.cast?.slice(0, 15).map((c) => ({
        tmdbId: c.id,
        name: c.name,
        character: c.character,
        profilePath: c.profile_path || '',
        order: c.order,
      })) ?? [],
    director: details?.credits?.crew?.find((c) => c.job === 'Director')?.name || '',
    trailerKey:
      details?.videos?.results?.find((v) => v.site === 'YouTube' && v.type === 'Trailer')?.key || '',
  }
}

function listParams(extra = {}) {
  return { language: 'en-US', page: 1, ...extra }
}

export async function getTrending(page = 1) {
  const [data, genreMap] = await Promise.all([
    tmdbFetch('/trending/movie/week', listParams({ page })),
    getGenreMap(),
  ])
  return {
    page: data.page,
    totalPages: Math.min(data.total_pages, 20),
    results: (data.results || []).map((m) => normalizeMovie(m, genreMap)),
  }
}

export async function getMovieList(kind, page = 1) {
  if (!['popular', 'upcoming', 'now_playing', 'top_rated'].includes(kind)) {
    throw new HttpError(400, `Unsupported movie list "${kind}"`)
  }
  const [data, genreMap] = await Promise.all([
    tmdbFetch(`/movie/${kind}`, listParams({ page })),
    getGenreMap(),
  ])
  return {
    page: data.page,
    totalPages: Math.min(data.total_pages, 20),
    results: (data.results || []).map((m) => normalizeMovie(m, genreMap)),
  }
}

export async function getMovieDetails(tmdbId) {
  const [data, genreMap] = await Promise.all([
    tmdbFetch(`/movie/${tmdbId}`, { language: 'en-US', append_to_response: 'credits,videos,keywords' }),
    getGenreMap(),
  ])
  return normalizeMovie(data, genreMap, data)
}

export async function searchMovies(query, page = 1) {
  if (!query?.trim()) return { page: 1, totalPages: 0, results: [] }
  const [data, genreMap] = await Promise.all([
    tmdbFetch('/search/movie', listParams({ query: query.trim(), page, include_adult: false })),
    getGenreMap(),
  ])
  return {
    page: data.page,
    totalPages: Math.min(data.total_pages, 20),
    results: (data.results || []).map((m) => normalizeMovie(m, genreMap)),
  }
}

export async function discoverByGenres(genreIds, { page = 1, sortBy = 'popularity.desc' } = {}) {
  const [data, genreMap] = await Promise.all([
    tmdbFetch('/discover/movie', {
      ...listParams({ page }),
      with_genres: genreIds.join(','),
      sort_by: sortBy,
      vote_count_gte: 50,
    }),
    getGenreMap(),
  ])
  return {
    page: data.page,
    totalPages: Math.min(data.total_pages, 20),
    results: (data.results || []).map((m) => normalizeMovie(m, genreMap)),
  }
}

export async function syncMovie(tmdbId) {
  const normalized = await getMovieDetails(tmdbId)
  return Movie.findOneAndUpdate({ tmdbId: normalized.tmdbId }, normalized, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  })
}

export async function syncMovieList(results) {
  if (!results?.length) return []

  const ops = results.map((movie) => ({
    updateOne: {
      filter: { tmdbId: movie.tmdbId },
      update: { $set: movie },
      upsert: true,
    },
  }))

  await Movie.bulkWrite(ops, { ordered: false })
  const ids = results.map((m) => m.tmdbId)
  return Movie.find({ tmdbId: { $in: ids } })
}

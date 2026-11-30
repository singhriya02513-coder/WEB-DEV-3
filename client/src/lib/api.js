const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const TOKEN_KEY = 'cinematic_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (response.status === 204) return null

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(data?.error?.message || `Request failed (${response.status})`)
    error.status = response.status
    error.details = data?.error?.details
    throw error
  }

  return data
}

const IMAGE_BASE = 'https://image.tmdb.org/t/p'

export function imageUrl(path, size = 'w500') {
  if (!path) return ''
  if (path.startsWith('/posters/') || path.startsWith('http') || path.startsWith('data:')) return path
  return `${IMAGE_BASE}/${size}${path}`
}

export function movieTitle(movie) {
  return movie?.title || movie?.name || 'Untitled'
}

export function movieKey(movie) {
  return movie?._id || movie?.tmdbId
}

export function formatYear(movie) {
  return movie?.year || (movie?.releaseDate ? String(movie.releaseDate).slice(0, 4) : '')
}

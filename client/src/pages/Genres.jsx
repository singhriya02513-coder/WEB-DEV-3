import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import MovieCard from '../components/MovieCard.jsx'
import Spinner from '../components/Spinner.jsx'

export default function Genres() {
  const [genres, setGenres] = useState([])
  const [selected, setSelected] = useState(null)
  const [movies, setMovies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    api('/genres')
      .then((data) => {
        if (!active) return
        const list = data.genres || []
        setGenres(list)
        setSelected(list[0] || null)
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!selected) return
    let active = true
    setLoading(true)
    setError('')

    api(`/movies/genre/${selected.id}`)
      .then((data) => active && setMovies(data.results || []))
      .catch(async () => {
        try {
          const data = await api(`/movies/db?genre=${encodeURIComponent(selected.name)}&limit=60`)
          if (active) setMovies(data.results || [])
        } catch (err) {
          if (active) {
            setMovies([])
            setError(err.message)
          }
        }
      })
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [selected])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-4xl tracking-wide">Browse by genre</h1>
      <p className="mt-1 text-sm text-cine-muted">Pick a lane and see what is playing there.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {genres.map((genre) => (
          <button
            key={genre.id}
            type="button"
            onClick={() => setSelected(genre)}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${
              selected?.id === genre.id
                ? 'border-cine-red bg-cine-red text-white'
                : 'border-white/10 bg-cine-card text-cine-muted hover:border-cine-red/50 hover:text-cine-text'
            }`}
          >
            {genre.name}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {loading && <Spinner label="Loading movies" />}
        {error && !loading && <p className="text-sm text-cine-muted">{error}</p>}
        {!loading && !error && movies.length === 0 && (
          <p className="text-sm text-cine-muted">Nothing here yet. Seed the database or add a TMDB key.</p>
        )}

        {!loading && movies.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {movies.map((movie) => (
              <MovieCard key={movie._id || movie.tmdbId} movie={movie} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import MovieCard from '../components/MovieCard.jsx'
import Spinner from '../components/Spinner.jsx'

export default function Search() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('idle')

  useEffect(() => {
    const trimmed = query.trim()

    if (!trimmed) {
      setResults([])
      setStatus('idle')
      return
    }

    setStatus('loading')

    const timer = setTimeout(async () => {
      try {
        const data = await api(`/movies/search?q=${encodeURIComponent(trimmed)}`)
        setResults(data.results || [])
      } catch {
        try {
          const catalog = await api('/movies/db?limit=100')
          const needle = trimmed.toLowerCase()
          setResults((catalog.results || []).filter((movie) => (movie.title || '').toLowerCase().includes(needle)))
        } catch {
          setResults([])
        }
      } finally {
        setStatus('done')
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [query])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-4xl tracking-wide">Search</h1>
      <p className="mt-1 text-sm text-cine-muted">Find a movie by title.</p>

      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search movies..."
        className="mt-6 w-full rounded-lg border border-white/10 bg-cine-card px-4 py-3 text-cine-text outline-none placeholder:text-cine-muted focus:border-cine-red"
      />

      <div className="mt-8">
        {status === 'loading' && <Spinner label="Searching" />}

        {status === 'done' && results.length === 0 && (
          <p className="text-sm text-cine-muted">No movies matched "{query}".</p>
        )}

        {results.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {results.map((movie) => (
              <MovieCard key={movie._id || movie.tmdbId} movie={movie} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

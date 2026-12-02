import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import MovieCard from '../components/MovieCard.jsx'
import Spinner from '../components/Spinner.jsx'

const SUGGESTED_QUERIES = ['Neon', 'Night', 'Space', 'Shadow', 'Last', 'Star']

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') || ''
  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('idle')

  useEffect(() => {
    const paramQuery = searchParams.get('q') || ''
    if (paramQuery !== query) {
      setQuery(paramQuery)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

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
    }, 350)

    return () => clearTimeout(timer)
  }, [query])

  function updateQuery(next) {
    setQuery(next)
    if (next.trim()) setSearchParams({ q: next }, { replace: true })
    else setSearchParams({}, { replace: true })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-4xl tracking-wide">Search catalog</h1>
      <p className="mt-1 text-sm text-cine-muted">Find any movie by title across TMDB and the local catalog.</p>

      <div className="relative mt-6">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-cine-muted"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          value={query}
          onChange={(event) => updateQuery(event.target.value)}
          placeholder="Search movies..."
          className="w-full rounded-xl border border-white/10 bg-cine-card py-3.5 pl-11 pr-20 text-cine-text outline-none transition-colors placeholder:text-cine-muted focus:border-cine-red"
        />
        {query && (
          <button
            type="button"
            onClick={() => updateQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-white/10 px-2.5 py-1 text-xs text-cine-muted hover:text-cine-text"
          >
            Clear
          </button>
        )}
      </div>

      {status === 'idle' && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-xs text-cine-muted">Try searching:</span>
          {SUGGESTED_QUERIES.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => updateQuery(term)}
              className="rounded-full border border-white/10 bg-cine-card px-3 py-1 text-xs text-cine-muted transition-colors hover:border-cine-red/50 hover:text-cine-text"
            >
              {term}
            </button>
          ))}
        </div>
      )}

      <div className="mt-8">
        {status === 'loading' && <Spinner label="Searching" />}

        {status === 'done' && results.length === 0 && (
          <div className="rounded-xl border border-white/10 bg-cine-card p-6 text-sm text-cine-muted">
            No movies matched <span className="text-cine-text">"{query}"</span>. Try another keyword.
          </div>
        )}

        {results.length > 0 && (
          <>
            <p className="mb-4 text-xs text-cine-muted">
              Showing {results.length} result{results.length === 1 ? '' : 's'} for "{query.trim()}"
            </p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {results.map((movie) => (
                <MovieCard key={movie._id || movie.tmdbId} movie={movie} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, imageUrl, movieTitle } from '../lib/api.js'
import Spinner from '../components/Spinner.jsx'

const FILTERS = ['all', 'planned', 'watching', 'watched']

export default function Watchlist() {
  const [items, setItems] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const data = await api('/watchlist')
      setItems(data.items || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function patchEntry(id, body) {
    try {
      const data = await api(`/watchlist/${id}`, { method: 'PATCH', body })
      setItems((current) => current.map((item) => (item._id === id ? data.item : item)))
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeEntry(id) {
    try {
      await api(`/watchlist/${id}`, { method: 'DELETE' })
      setItems((current) => current.filter((item) => item._id !== id))
    } catch (err) {
      setError(err.message)
    }
  }

  const filtered = filter === 'all' ? items : items.filter((item) => item.status === filter)

  if (loading) return <Spinner label="Loading your watchlist" />

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl tracking-wide">My watchlist</h1>
          <p className="mt-1 text-sm text-cine-muted">{items.length} title(s) saved</p>
        </div>
        <Link to="/genres" className="text-sm text-cine-red hover:underline">
          Find more movies
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setFilter(option)}
            className={`rounded-full border px-4 py-1.5 text-sm capitalize ${
              filter === option
                ? 'border-cine-red bg-cine-red text-white'
                : 'border-white/10 bg-cine-card text-cine-muted hover:text-cine-text'
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 text-sm text-cine-red">{error}</p>}

      <div className="mt-6 space-y-3">
        {filtered.length === 0 && (
          <div className="rounded-xl border border-white/10 bg-cine-card p-6 text-sm text-cine-muted">
            Nothing here yet. Open a movie and choose "Add to watchlist".
          </div>
        )}

        {filtered.map((entry) => {
          const movie = entry.movie || {}
          const poster = imageUrl(movie.posterPath, 'w200')
          return (
            <div
              key={entry._id}
              className="flex flex-col gap-4 rounded-xl border border-white/10 bg-cine-card p-3 sm:flex-row sm:items-center"
            >
              <Link to={`/movie/${movie._id || movie.tmdbId}`} className="flex flex-1 items-center gap-3">
                {poster ? (
                  <img src={poster} alt="" className="h-24 w-16 rounded object-cover ring-1 ring-white/10" />
                ) : (
                  <div className="flex h-24 w-16 items-center justify-center rounded bg-cine-elevated font-display text-2xl text-cine-red">
                    C
                  </div>
                )}
                <div>
                  <p className="font-medium text-cine-text">{movieTitle(movie)}</p>
                  <p className="text-xs text-cine-muted">
                    {movie.year || 'Unknown year'}
                    {movie.voteAverage ? ` - ${Number(movie.voteAverage).toFixed(1)}/10` : ''}
                  </p>
                  {entry.notes && <p className="mt-1 line-clamp-2 text-xs text-cine-muted">{entry.notes}</p>}
                </div>
              </Link>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={entry.status}
                  onChange={(event) => patchEntry(entry._id, { status: event.target.value })}
                  className="rounded border border-white/10 bg-cine-black px-2 py-1.5 text-xs capitalize outline-none focus:border-cine-red"
                >
                  <option value="planned">planned</option>
                  <option value="watching">watching</option>
                  <option value="watched">watched</option>
                </select>

                <select
                  value={entry.rating || ''}
                  onChange={(event) =>
                    patchEntry(entry._id, {
                      rating: event.target.value ? Number(event.target.value) : null,
                    })
                  }
                  className="rounded border border-white/10 bg-cine-black px-2 py-1.5 text-xs outline-none focus:border-cine-red"
                >
                  <option value="">rate</option>
                  {Array.from({ length: 10 }, (_, index) => index + 1).map((score) => (
                    <option key={score} value={score}>
                      {score}/10
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => removeEntry(entry._id)}
                  className="rounded border border-white/10 px-2 py-1.5 text-xs text-cine-muted hover:border-cine-red hover:text-cine-red"
                >
                  Remove
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

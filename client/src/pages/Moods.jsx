import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import { useAuth } from '../context/useAuth.js'
import MovieCard from '../components/MovieCard.jsx'
import MoodPicker from '../components/MoodPicker.jsx'
import Spinner from '../components/Spinner.jsx'

export default function Moods() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const mood = searchParams.get('mood') || 'thriller'

  const [items, setItems] = useState([])
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(Boolean(user))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) {
      setItems([])
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError('')

    api(`/recommendations?mood=${encodeURIComponent(mood)}&limit=24`)
      .then((data) => {
        if (!active) return
        setItems(data.items || [])
        setProfile(data.profile || null)
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [mood, user])

  function chooseMood(next) {
    setSearchParams({ mood: next })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-4xl tracking-wide">Mood matching</h1>
      <p className="mt-1 text-sm text-cine-muted">
        We map your mood to genres, then rank movies by your taste.
      </p>

      <div className="mt-6">
        <MoodPicker selected={mood} onSelect={chooseMood} />
      </div>

      {!user && (
        <div className="mt-8 rounded-xl border border-white/10 bg-cine-card p-6">
          <p className="text-sm text-cine-muted">
            Mood recommendations are personalized, so you need an account first.
          </p>
          <div className="mt-4 flex gap-3">
            <Link to="/login" className="rounded bg-cine-red px-4 py-2 text-sm font-semibold text-white">
              Log in
            </Link>
            <Link to="/signup" className="rounded border border-white/15 px-4 py-2 text-sm text-cine-text">
              Sign up
            </Link>
          </div>
        </div>
      )}

      {user && profile && (
        <p className="mt-4 text-xs text-cine-muted">
          Mood genres: {profile.topGenres?.slice(0, 5).join(', ') || 'building your profile'} - target rating{' '}
          {profile.targetRating}
        </p>
      )}

      <div className="mt-6">
        {loading && <Spinner label="Finding your matches" />}
        {error && !loading && <p className="text-sm text-cine-red">{error}</p>}

        {!loading && user && items.length === 0 && !error && (
          <p className="text-sm text-cine-muted">
            No matches for this mood yet. Rate a few movies or seed more titles, then try again.
          </p>
        )}

        {!loading && items.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {items.map((movie) => (
              <MovieCard key={movie._id || movie.tmdbId} movie={movie} score={movie.score} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

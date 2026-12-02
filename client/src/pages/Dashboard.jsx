import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, movieTitle } from '../lib/api.js'
import Spinner from '../components/Spinner.jsx'
import MovieRow from '../components/MovieRow.jsx'

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-cine-card to-cine-elevated/40 p-5 shadow-lg">
      <p className="text-xs font-medium uppercase tracking-wider text-cine-muted">{label}</p>
      <p className="mt-2 font-display text-4xl tracking-wide text-cine-text">{value}</p>
      {hint && <p className="mt-1 text-xs text-cine-muted">{hint}</p>}
    </div>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    api('/dashboard')
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label="Building your dashboard" />
  if (error) return <p className="mx-auto max-w-5xl px-4 py-16 text-sm text-cine-red">{error}</p>
  if (!data) return null

  const { totals, ratings, topGenres, topRated, recentReviews } = data
  const maxGenreCount = Math.max(...topGenres.map((genre) => genre.count), 1)
  const topRatedMovies = (topRated || []).map((entry) => entry.movie).filter(Boolean)

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cine-red">Personal Analytics</p>
          <h1 className="mt-1 font-display text-4xl tracking-wide">Your dashboard</h1>
          <p className="mt-1 text-sm text-cine-muted">A quick read on your watchlist, ratings and taste.</p>
        </div>
        <Link
          to="/watchlist"
          className="rounded-full border border-white/15 bg-cine-card px-4 py-2 text-xs font-medium text-cine-text hover:border-cine-red/50"
        >
          Manage watchlist &rarr;
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="In watchlist" value={totals.watchlist} hint={`${totals.byStatus.watched} watched`} />
        <StatCard label="Average rating" value={ratings.average || 0} hint={`${ratings.ratedCount} rated`} />
        <StatCard label="Collections" value={totals.collections} hint="Custom lists" />
        <StatCard label="Watch history" value={totals.history} hint="Sessions logged" />
      </div>

      <section>
        <h2 className="mb-3 font-display text-2xl tracking-wide">Your top genres</h2>
        {topGenres.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-cine-card p-6 text-sm text-cine-muted">
            Rate or save a few movies to see your genre mix.{' '}
            <Link to="/genres" className="text-cine-red hover:underline">
              Browse genres
            </Link>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-white/10 bg-cine-card p-5">
            {topGenres.map((genre) => (
              <div key={genre.genre} className="flex items-center gap-3">
                <span className="w-32 shrink-0 text-sm font-medium text-cine-text">{genre.genre}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-cine-elevated">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cine-red-dark to-cine-red transition-all"
                    style={{ width: `${Math.round((genre.count / maxGenreCount) * 100)}%` }}
                  />
                </div>
                <span className="w-28 text-right text-xs text-cine-muted">
                  {genre.count} title{genre.count === 1 ? '' : 's'}
                  {genre.avgRating ? ` · ★ ${genre.avgRating}` : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {topRatedMovies.length > 0 && <MovieRow title="Your highest rated" movies={topRatedMovies} />}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-2xl tracking-wide">Recent reviews</h2>
          <Link to="/watchlist" className="text-sm text-cine-muted hover:text-cine-red">
            See watchlist
          </Link>
        </div>

        {recentReviews.length === 0 ? (
          <p className="text-sm text-cine-muted">You have not reviewed anything yet.</p>
        ) : (
          <div className="space-y-3">
            {recentReviews.map((review) => (
              <div key={review._id} className="rounded-2xl border border-white/10 bg-cine-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium">
                    {review.movie ? movieTitle(review.movie) : 'Movie'}
                    <span className="ml-2 rounded-full bg-cine-red/15 px-2 py-0.5 text-xs font-semibold text-cine-red">
                      ★ {review.rating}/10
                    </span>
                  </p>
                  {review.movie && (
                    <Link to={`/movie/${review.movie._id}`} className="text-xs text-cine-muted hover:text-cine-red">
                      View movie &rarr;
                    </Link>
                  )}
                </div>
                {review.title && <p className="mt-1 text-sm text-cine-text">{review.title}</p>}
                <p className="mt-1 line-clamp-2 text-sm text-white/70">{review.body}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

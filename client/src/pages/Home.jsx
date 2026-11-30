import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, imageUrl, movieKey, movieTitle } from '../lib/api.js'
import { useAuth } from '../context/useAuth.js'
import MovieRow from '../components/MovieRow.jsx'
import MoodPicker from '../components/MoodPicker.jsx'
import Spinner from '../components/Spinner.jsx'

function Hero({ movie }) {
  const backdrop = imageUrl(movie.backdropPath, 'original')
  const poster = imageUrl(movie.posterPath, 'w500')

  return (
    <section className="relative overflow-hidden">
      {backdrop ? (
        <img src={backdrop} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(216,31,38,0.35),transparent_55%)]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-cine-black via-cine-black/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-32 cine-fade" />

      <div className="relative mx-auto flex max-w-7xl flex-col justify-end px-4 pb-12 pt-20 sm:min-h-[540px] sm:pb-16 sm:pt-32">
        <div className="flex items-end gap-6">
          {poster && (
            <img
              src={poster}
              alt=""
              className="hidden w-40 rounded-lg shadow-2xl ring-1 ring-white/10 md:block"
            />
          )}
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-cine-red">Featured</p>
            <h1 className="mt-2 font-display text-4xl leading-none tracking-wide text-white sm:text-6xl">
              {movieTitle(movie)}
            </h1>
            <p className="mt-3 line-clamp-3 max-w-xl text-sm text-white/70">{movie.overview}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to={`/movie/${movieKey(movie)}`}
                className="rounded bg-cine-red px-5 py-2.5 text-sm font-semibold text-white hover:bg-cine-red-dark"
              >
                View details
              </Link>
              <Link
                to="/moods"
                className="rounded border border-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:border-white/40"
              >
                Pick a mood
              </Link>
              {movie.voteAverage > 0 && (
                <span className="text-sm text-amber-400">{Number(movie.voteAverage).toFixed(1)} / 10</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [rows, setRows] = useState({ trending: [], popular: [], upcoming: [], forYou: [] })

  useEffect(() => {
    let active = true
    const userId = user?._id

    async function load() {
      setLoading(true)

      let stored = []
      try {
        const db = await api('/movies/db?limit=20')
        stored = db.results || []
      } catch {
        stored = []
      }

      async function fetchRow(path, sortFn) {
        try {
          const data = await api(path)
          if (data?.results?.length) return data.results
        } catch {
          // fall through to stored catalog
        }
        const list = [...stored]
        if (sortFn) list.sort(sortFn)
        return list
      }

      const [trending, popular, upcoming] = await Promise.all([
        fetchRow('/movies/trending'),
        fetchRow('/movies/popular'),
        fetchRow('/movies/upcoming', (a, b) => (b.year || 0) - (a.year || 0)),
      ])

      let forYou = []
      if (userId) {
        try {
          const recs = await api('/recommendations?limit=12')
          forYou = recs.items || []
        } catch {
          forYou = []
        }
      }

      if (active) {
        setRows({ trending, popular, upcoming, forYou })
        setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [user?._id])

  if (loading) return <Spinner label="Loading the latest movies" />

  const hero = rows.trending[0] || rows.popular[0] || rows.upcoming[0]
  const hasMovies = rows.trending.length || rows.popular.length || rows.upcoming.length

  return (
    <div className="pb-16">
      {hero && <Hero movie={hero} />}

      <div className="mx-auto max-w-7xl space-y-10 px-4 pt-8">
        {!hasMovies && (
          <div className="rounded-lg border border-white/10 bg-cine-card p-6 text-sm text-cine-muted">
            No movies found yet. Run <code className="text-cine-text">npm run seed</code> in the server folder,
            or add a TMDB key to <code className="text-cine-text">server/.env</code>.
          </div>
        )}

        <section className="space-y-4 rounded-xl border border-white/5 bg-cine-card p-5">
          <div>
            <h2 className="font-display text-2xl tracking-wide">What are you in the mood for?</h2>
            <p className="text-sm text-cine-muted">Pick a mood and we will match it to genres and titles.</p>
          </div>
          <MoodPicker onSelect={(mood) => navigate(`/moods?mood=${mood}`)} />
        </section>

        {user && (
          <MovieRow
            title={`For you, ${user.name.split(' ')[0]}`}
            subtitle="Based on your ratings and watchlist"
            movies={rows.forYou}
            viewAllTo="/moods"
          />
        )}

        <MovieRow title="Trending this week" movies={rows.trending} />
        <MovieRow title="Popular now" movies={rows.popular} />
        <MovieRow title="Coming soon" movies={rows.upcoming} />

        {!user && (
          <section className="rounded-xl border border-cine-red/30 bg-cine-red/5 p-6">
            <h2 className="font-display text-2xl tracking-wide">Get your own recommendations</h2>
            <p className="mt-1 text-sm text-cine-muted">
              Sign up, rate a few movies, and Cinematic will learn what you like.
            </p>
            <div className="mt-4 flex gap-3">
              <Link to="/signup" className="rounded bg-cine-red px-4 py-2 text-sm font-semibold text-white">
                Create an account
              </Link>
              <Link to="/login" className="rounded border border-white/15 px-4 py-2 text-sm text-cine-text">
                Log in
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

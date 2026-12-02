import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, formatYear, imageUrl, movieKey, movieTitle } from '../lib/api.js'
import { useAuth } from '../context/useAuth.js'
import MovieRow from '../components/MovieRow.jsx'
import MoodPicker from '../components/MoodPicker.jsx'
import Spinner from '../components/Spinner.jsx'

function Hero({ movies = [] }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const total = movies.length

  useEffect(() => {
    setIndex(0)
  }, [total])

  useEffect(() => {
    if (total <= 1 || paused) return
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % total)
    }, 7000)
    return () => clearInterval(timer)
  }, [total, paused])

  const movie = movies[index] || movies[0]
  if (!movie) return null

  const backdrop = imageUrl(movie.backdropPath, 'original')
  const poster = imageUrl(movie.posterPath, 'w500')
  const genres = Array.isArray(movie.genres) ? movie.genres.slice(0, 3) : []
  const year = formatYear(movie)

  return (
    <section
      className="relative overflow-hidden border-b border-white/5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {backdrop ? (
        <img
          key={movieKey(movie)}
          src={backdrop}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-50 transition-opacity duration-700"
        />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(216,31,38,0.35),transparent_55%)]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-cine-black via-cine-black/85 to-cine-black/30" />
      <div className="absolute inset-x-0 bottom-0 h-36 cine-fade" />

      <div className="relative mx-auto flex max-w-7xl flex-col justify-end px-4 pb-12 pt-20 sm:min-h-[540px] sm:pb-16 sm:pt-28">
        <div className="flex items-end gap-7">
          {poster && (
            <Link to={`/movie/${movieKey(movie)}`} className="hidden shrink-0 md:block">
              <img
                src={poster}
                alt={movieTitle(movie)}
                className="w-44 rounded-xl shadow-2xl ring-1 ring-white/15 transition-transform duration-300 hover:scale-[1.02]"
              />
            </Link>
          )}
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-cine-red/20 px-2.5 py-0.5 font-semibold uppercase tracking-[0.22em] text-cine-red ring-1 ring-cine-red/40">
                Featured #{index + 1}
              </span>
              {year && <span className="text-white/70">{year}</span>}
              {movie.runtime > 0 && <span className="text-white/70">· {movie.runtime} min</span>}
              {movie.voteAverage > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 font-semibold text-amber-400 ring-1 ring-white/10">
                  ★ {Number(movie.voteAverage).toFixed(1)}
                </span>
              )}
            </div>

            <h1 className="mt-3 font-display text-4xl leading-none tracking-wide text-white sm:text-6xl">
              {movieTitle(movie)}
            </h1>

            {genres.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full border border-white/15 bg-black/40 px-2.5 py-0.5 text-[11px] text-white/80 backdrop-blur-sm"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}

            <p className="mt-3 line-clamp-3 max-w-xl text-sm leading-relaxed text-white/75">{movie.overview}</p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to={`/movie/${movieKey(movie)}`}
                className="rounded-full bg-cine-red px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cine-red/30 transition-colors hover:bg-cine-red-dark"
              >
                View details
              </Link>
              <Link
                to="/moods"
                className="rounded-full border border-white/20 bg-white/5 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:border-white/40 hover:bg-white/10"
              >
                Pick a mood
              </Link>
            </div>
          </div>
        </div>

        {total > 1 && (
          <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-4">
            <div className="flex items-center gap-2">
              {movies.map((item, dotIdx) => (
                <button
                  key={movieKey(item)}
                  type="button"
                  onClick={() => setIndex(dotIdx)}
                  aria-label={`Show featured movie ${dotIdx + 1}: ${movieTitle(item)}`}
                  className={`h-1.5 rounded-full transition-all ${
                    dotIdx === index ? 'w-8 bg-cine-red' : 'w-2 bg-white/30 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIndex((current) => (current - 1 + total) % total)}
                aria-label="Previous featured movie"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/40 text-sm text-white/80 transition-colors hover:border-cine-red hover:text-white"
              >
                &lsaquo;
              </button>
              <button
                type="button"
                onClick={() => setIndex((current) => (current + 1) % total)}
                aria-label="Next featured movie"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/40 text-sm text-white/80 transition-colors hover:border-cine-red hover:text-white"
              >
                &rsaquo;
              </button>
            </div>
          </div>
        )}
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

  const heroMovies = (rows.trending.length ? rows.trending : rows.popular.length ? rows.popular : rows.upcoming).slice(
    0,
    5,
  )
  const hasMovies = rows.trending.length || rows.popular.length || rows.upcoming.length

  return (
    <div className="pb-16">
      {heroMovies.length > 0 && <Hero movies={heroMovies} />}

      <div className="mx-auto max-w-7xl space-y-12 px-4 pt-8">
        {!hasMovies && (
          <div className="rounded-2xl border border-white/10 bg-cine-card p-6 text-sm text-cine-muted">
            No movies found yet. Run <code className="text-cine-text">npm run seed</code> in the server folder,
            or add a TMDB key to <code className="text-cine-text">server/.env</code>.
          </div>
        )}

        <section className="space-y-4 rounded-2xl border border-white/10 bg-gradient-to-br from-cine-card via-cine-card to-cine-elevated/50 p-6 shadow-xl">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cine-red">Mood Discovery</p>
              <h2 className="mt-1 font-display text-2xl tracking-wide sm:text-3xl">What are you in the mood for?</h2>
              <p className="text-sm text-cine-muted">Pick a mood and we will match it to genres and titles.</p>
            </div>
            <Link to="/moods" className="text-xs font-medium text-cine-muted hover:text-cine-red">
              Open mood matcher &rarr;
            </Link>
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

        <MovieRow title="Trending this week" movies={rows.trending} viewAllTo="/genres" />
        <MovieRow title="Popular now" movies={rows.popular} />
        <MovieRow title="Coming soon" movies={rows.upcoming} />

        {!user && (
          <section className="relative overflow-hidden rounded-2xl border border-cine-red/30 bg-gradient-to-r from-cine-red/15 via-cine-card to-cine-card p-7 shadow-xl">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cine-red">Personalized For You</p>
              <h2 className="mt-1 font-display text-3xl tracking-wide">Get your own recommendations</h2>
              <p className="mt-2 text-sm text-cine-muted">
                Sign up, rate a few movies, build custom watchlists, and Cinematic will adapt to your taste.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to="/signup"
                  className="rounded-full bg-cine-red px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-cine-red/30 transition-colors hover:bg-cine-red-dark"
                >
                  Create an account
                </Link>
                <Link
                  to="/login"
                  className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-cine-text transition-colors hover:border-white/30"
                >
                  Log in
                </Link>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

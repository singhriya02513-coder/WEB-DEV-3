import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, imageUrl, movieTitle } from '../lib/api.js'
import { useAuth } from '../context/useAuth.js'
import Spinner from '../components/Spinner.jsx'
import MovieRow from '../components/MovieRow.jsx'

function Stars({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1">
      {Array.from({ length: 10 }, (_, index) => index + 1).map((score) => (
        <button
          key={score}
          type="button"
          onClick={() => onChange?.(score)}
          className={`h-7 w-7 rounded text-xs font-semibold ${
            score <= value ? 'bg-cine-red text-white' : 'bg-cine-elevated text-cine-muted'
          }`}
        >
          {score}
        </button>
      ))}
    </div>
  )
}

export default function MovieDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [movie, setMovie] = useState(null)
  const [reviews, setReviews] = useState([])
  const [similar, setSimilar] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ rating: 8, title: '', body: '' })
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await api(`/movies/${id}`)
      setMovie(data.movie)

      const [reviewData, similarData] = await Promise.all([
        api(`/reviews/movie/${id}`).catch(() => ({ items: [] })),
        api(`/movies/${id}/similar`).catch(() => ({ items: [] })),
      ])

      setReviews(reviewData.items || [])
      setSimilar(similarData.items || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  async function requireLogin() {
    if (!user) {
      navigate('/login', { state: { from: `/movie/${id}` } })
      return false
    }
    return true
  }

  async function addToWatchlist(status) {
    if (!(await requireLogin())) return
    try {
      await api('/watchlist', {
        method: 'POST',
        body: { movieId: String(movie._id || movie.tmdbId), status },
      })
      setNotice(status === 'watched' ? 'Marked as watched' : 'Added to your watchlist')
    } catch (err) {
      setNotice(err.message)
    }
  }

  async function submitReview(event) {
    event.preventDefault()
    if (!(await requireLogin())) return

    setSubmitting(true)
    try {
      await api(`/reviews/movie/${movie._id || movie.tmdbId}`, {
        method: 'POST',
        body: { rating: Number(form.rating), title: form.title, body: form.body },
      })
      setForm({ rating: 8, title: '', body: '' })
      const data = await api(`/reviews/movie/${id}`)
      setReviews(data.items || [])
      setNotice('Review posted')
    } catch (err) {
      setNotice(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function toggleLike(reviewId) {
    if (!(await requireLogin())) return
    try {
      const data = await api(`/reviews/${reviewId}/like`, { method: 'POST' })
      setReviews((items) =>
        items.map((review) =>
          review._id === reviewId
            ? { ...review, liked: data.liked, likeCount: data.likeCount }
            : review,
        ),
      )
    } catch (err) {
      setNotice(err.message)
    }
  }

  if (loading) return <Spinner label="Loading movie" />

  if (error || !movie) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-lg text-cine-text">{error || 'Movie not found'}</p>
        <Link to="/" className="mt-4 inline-block text-cine-red hover:underline">
          Back to home
        </Link>
      </div>
    )
  }

  const backdrop = imageUrl(movie.backdropPath, 'original')
  const poster = imageUrl(movie.posterPath, 'w500')
  const genres = movie.genres || []
  const cast = movie.cast || []

  return (
    <div className="pb-16">
      <section className="relative overflow-hidden">
        {backdrop && <img src={backdrop} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
        <div className="absolute inset-0 bg-gradient-to-t from-cine-black via-cine-black/80 to-cine-black/40" />

        <div className="relative mx-auto max-w-7xl px-4 py-12">
          <Link to="/" className="text-sm text-cine-muted hover:text-cine-red">
            &larr; Back
          </Link>

          <div className="mt-6 flex flex-col gap-8 sm:flex-row">
            <div className="w-40 shrink-0 sm:w-56">
              {poster ? (
                <img src={poster} alt={movieTitle(movie)} className="w-full rounded-lg ring-1 ring-white/10" />
              ) : (
                <div className="flex aspect-[2/3] items-center justify-center rounded-lg bg-cine-card font-display text-5xl text-cine-red ring-1 ring-white/10">
                  C
                </div>
              )}
            </div>

            <div className="max-w-3xl">
              <h1 className="font-display text-4xl leading-none tracking-wide sm:text-6xl">
                {movieTitle(movie)}
              </h1>
              {movie.tagline && <p className="mt-2 text-sm italic text-cine-muted">{movie.tagline}</p>}

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-cine-muted">
                {movie.year && <span>{movie.year}</span>}
                {movie.runtime > 0 && <span>{movie.runtime} min</span>}
                {movie.voteAverage > 0 && (
                  <span className="text-amber-400">{Number(movie.voteAverage).toFixed(1)} / 10</span>
                )}
                {movie.language && <span className="uppercase">{movie.language}</span>}
                {movie.director && <span>Directed by {movie.director}</span>}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {genres.map((genre) => (
                  <span key={genre} className="rounded-full border border-white/10 px-3 py-1 text-xs text-cine-muted">
                    {genre}
                  </span>
                ))}
              </div>

              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/75">{movie.overview}</p>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => addToWatchlist('planned')}
                  className="rounded bg-cine-red px-5 py-2.5 text-sm font-semibold text-white hover:bg-cine-red-dark"
                >
                  Add to watchlist
                </button>
                <button
                  type="button"
                  onClick={() => addToWatchlist('watched')}
                  className="rounded border border-white/15 px-5 py-2.5 text-sm text-cine-text hover:border-white/35"
                >
                  Mark as watched
                </button>
                {user && (
                  <Link
                    to={`/moods?mood=${(movie.moods && movie.moods[0]) || 'drama'}`}
                    className="rounded border border-white/15 px-5 py-2.5 text-sm text-cine-text hover:border-white/35"
                  >
                    More like this mood
                  </Link>
                )}
              </div>

              {notice && <p className="mt-3 text-sm text-amber-400">{notice}</p>}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 pt-8">
        {movie.trailerKey && (
          <section>
            <h2 className="mb-3 font-display text-2xl tracking-wide">Trailer</h2>
            <div className="aspect-video w-full overflow-hidden rounded-xl ring-1 ring-white/10">
              <iframe
                src={`https://www.youtube.com/embed/${movie.trailerKey}`}
                title={`${movieTitle(movie)} trailer`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </section>
        )}

        {cast.length > 0 && (
          <section>
            <h2 className="mb-3 font-display text-2xl tracking-wide">Top cast</h2>
            <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
              {cast.map((member) => {
                const photo = imageUrl(member.profilePath, 'w185')
                return (
                  <div key={`${member.tmdbId}-${member.order}`} className="w-28 shrink-0 text-center">
                    {photo ? (
                      <img
                        src={photo}
                        alt={member.name}
                        className="mx-auto h-28 w-28 rounded-full object-cover ring-1 ring-white/10"
                      />
                    ) : (
                      <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-cine-card font-display text-3xl text-cine-red ring-1 ring-white/10">
                        {member.name?.[0] || '?'}
                      </div>
                    )}
                    <p className="mt-2 line-clamp-1 text-xs font-medium">{member.name}</p>
                    <p className="line-clamp-1 text-[11px] text-cine-muted">{member.character}</p>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        <section>
          <h2 className="mb-3 font-display text-2xl tracking-wide">Reviews</h2>
          <p className="mb-4 text-sm text-cine-muted">{reviews.length} review(s)</p>

          {user && (
            <form onSubmit={submitReview} className="mb-8 space-y-3 rounded-xl border border-white/10 bg-cine-card p-4">
              <div>
                <span className="text-sm text-cine-muted">Your rating</span>
                <div className="mt-1">
                  <Stars value={form.rating} onChange={(rating) => setForm((prev) => ({ ...prev, rating }))} />
                </div>
              </div>
              <input
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Review title (optional)"
                className="w-full rounded border border-white/10 bg-cine-black px-3 py-2 text-sm outline-none focus:border-cine-red"
              />
              <textarea
                value={form.body}
                onChange={(event) => setForm((prev) => ({ ...prev, body: event.target.value }))}
                placeholder="What did you think?"
                required
                rows={3}
                className="w-full rounded border border-white/10 bg-cine-black px-3 py-2 text-sm outline-none focus:border-cine-red"
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded bg-cine-red px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {submitting ? 'Posting...' : 'Post review'}
              </button>
            </form>
          )}

          <div className="space-y-4">
            {reviews.length === 0 && <p className="text-sm text-cine-muted">No reviews yet. Be the first.</p>}
            {reviews.map((review) => (
              <article key={review._id} className="rounded-xl border border-white/10 bg-cine-card p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">
                      {review.user?.name || 'Member'}
                      <span className="ml-2 rounded bg-cine-red/15 px-1.5 py-0.5 text-xs text-cine-red">
                        {review.rating}/10
                      </span>
                    </p>
                    {review.title && <p className="mt-1 text-sm font-medium text-cine-text">{review.title}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleLike(review._id)}
                    className={`rounded border px-2 py-1 text-xs ${
                      review.liked
                        ? 'border-cine-red text-cine-red'
                        : 'border-white/10 text-cine-muted hover:text-cine-text'
                    }`}
                  >
                    Like {review.likeCount || 0}
                  </button>
                </div>
                <p className="mt-2 text-sm text-white/70">{review.body}</p>
              </article>
            ))}
          </div>
        </section>

        {similar.length > 0 && <MovieRow title="More like this" movies={similar} />}
      </div>
    </div>
  )
}

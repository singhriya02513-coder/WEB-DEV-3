import { Link } from 'react-router-dom'
import { formatYear, imageUrl, movieKey, movieTitle } from '../lib/api.js'

export default function MovieCard({ movie, score }) {
  const poster = imageUrl(movie.posterPath, 'w500')
  const key = movieKey(movie)
  const genres = Array.isArray(movie.genres) ? movie.genres.slice(0, 2) : []

  return (
    <Link to={`/movie/${key}`} className="group block w-full">
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-cine-card shadow-lg ring-1 ring-white/10 transition duration-300 group-hover:-translate-y-1 group-hover:ring-cine-red/60">
        {poster ? (
          <img
            src={poster}
            alt={movieTitle(movie)}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-cine-elevated to-cine-black px-3 text-center">
            <span className="font-display text-4xl text-cine-red">C</span>
            <span className="mt-2 line-clamp-3 text-xs text-cine-muted">{movieTitle(movie)}</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {movie.voteAverage > 0 && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-amber-400 backdrop-blur-sm ring-1 ring-white/10">
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-3 w-3">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.446a1 1 0 00-.364 1.118l1.287 3.957c.3.921-.755 1.688-1.54 1.118l-3.367-2.446a1 1 0 00-1.175 0l-3.367 2.446c-.784.57-1.838-.197-1.539-1.118l1.287-3.957a1 1 0 00-.364-1.118L2.063 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69l1.286-3.957z" />
            </svg>
            {Number(movie.voteAverage).toFixed(1)}
          </span>
        )}

        {typeof score === 'number' && (
          <span className="absolute bottom-2 left-2 rounded-md bg-cine-red/95 px-2 py-0.5 text-[11px] font-semibold text-white shadow">
            {Math.round(score * 100)}% match
          </span>
        )}

        {typeof score !== 'number' && genres.length > 0 && (
          <div className="pointer-events-none absolute inset-x-2 bottom-2 flex flex-wrap gap-1 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            {genres.map((genre) => (
              <span
                key={genre}
                className="rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm"
              >
                {genre}
              </span>
            ))}
          </div>
        )}
      </div>
      <h3 className="mt-2.5 line-clamp-1 text-sm font-medium text-cine-text transition-colors group-hover:text-cine-red">
        {movieTitle(movie)}
      </h3>
      <p className="text-xs text-cine-muted">{formatYear(movie) || 'Unknown year'}</p>
    </Link>
  )
}

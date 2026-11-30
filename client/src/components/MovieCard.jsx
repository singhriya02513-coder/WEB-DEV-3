import { Link } from 'react-router-dom'
import { formatYear, imageUrl, movieKey, movieTitle } from '../lib/api.js'

export default function MovieCard({ movie, score }) {
  const poster = imageUrl(movie.posterPath, 'w500')
  const key = movieKey(movie)

  return (
    <Link to={`/movie/${key}`} className="group block w-full">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-cine-card ring-1 ring-white/5">
        {poster ? (
          <img
            src={poster}
            alt={movieTitle(movie)}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-cine-elevated to-cine-black px-2 text-center">
            <span className="font-display text-3xl text-cine-red">C</span>
            <span className="mt-2 line-clamp-3 text-xs text-cine-muted">{movieTitle(movie)}</span>
          </div>
        )}

        {movie.voteAverage > 0 && (
          <span className="absolute left-2 top-2 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-amber-400">
            {Number(movie.voteAverage).toFixed(1)}
          </span>
        )}

        {typeof score === 'number' && (
          <span className="absolute bottom-2 left-2 rounded bg-cine-red px-1.5 py-0.5 text-[11px] font-semibold text-white">
            {Math.round(score * 100)}% match
          </span>
        )}
      </div>
      <h3 className="mt-2 line-clamp-1 text-sm font-medium text-cine-text group-hover:text-cine-red">
        {movieTitle(movie)}
      </h3>
      <p className="text-xs text-cine-muted">{formatYear(movie) || 'Unknown year'}</p>
    </Link>
  )
}

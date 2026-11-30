import { Link } from 'react-router-dom'
import MovieCard from './MovieCard.jsx'

export default function MovieRow({ title, subtitle, movies = [], viewAllTo }) {
  if (!movies.length) return null

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl tracking-wide text-cine-text sm:text-3xl">{title}</h2>
          {subtitle && <p className="text-sm text-cine-muted">{subtitle}</p>}
        </div>
        {viewAllTo && (
          <Link to={viewAllTo} className="text-sm text-cine-muted hover:text-cine-red">
            See all
          </Link>
        )}
      </div>

      <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
        {movies.map((movie) => (
          <div key={movie._id || movie.tmdbId} className="w-[140px] shrink-0 sm:w-[175px]">
            <MovieCard movie={movie} />
          </div>
        ))}
      </div>
    </section>
  )
}

import { useRef } from 'react'
import { Link } from 'react-router-dom'
import MovieCard from './MovieCard.jsx'

export default function MovieRow({ title, subtitle, movies = [], viewAllTo }) {
  const scrollerRef = useRef(null)

  if (!movies.length) return null

  function scrollByOffset(direction) {
    if (!scrollerRef.current) return
    const step = Math.max(scrollerRef.current.clientWidth * 0.75, 320)
    scrollerRef.current.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  return (
    <section className="group/row space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div className="border-l-2 border-cine-red pl-3">
          <h2 className="font-display text-2xl tracking-wide text-cine-text sm:text-3xl">{title}</h2>
          {subtitle && <p className="text-sm text-cine-muted">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={() => scrollByOffset(-1)}
              aria-label={`Scroll ${title} left`}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-cine-card text-cine-muted transition-colors hover:border-cine-red/60 hover:text-white"
            >
              &lsaquo;
            </button>
            <button
              type="button"
              onClick={() => scrollByOffset(1)}
              aria-label={`Scroll ${title} right`}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-cine-card text-cine-muted transition-colors hover:border-cine-red/60 hover:text-white"
            >
              &rsaquo;
            </button>
          </div>
          {viewAllTo && (
            <Link to={viewAllTo} className="ml-1 text-sm font-medium text-cine-muted hover:text-cine-red">
              See all &rarr;
            </Link>
          )}
        </div>
      </div>

      <div ref={scrollerRef} className="no-scrollbar flex gap-4 overflow-x-auto pb-2 pt-1">
        {movies.map((movie) => (
          <div key={movie._id || movie.tmdbId} className="w-[144px] shrink-0 sm:w-[178px]">
            <MovieCard movie={movie} />
          </div>
        ))}
      </div>
    </section>
  )
}

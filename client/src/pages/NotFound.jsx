import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <p className="font-display text-7xl text-cine-red">404</p>
      <h1 className="mt-2 font-display text-3xl tracking-wide">Scene not found</h1>
      <p className="mt-2 text-sm text-cine-muted">
        This reel does not exist. Let us get you back to the movies.
      </p>
      <Link
        to="/"
        className="mt-6 rounded bg-cine-red px-5 py-2.5 text-sm font-semibold text-white hover:bg-cine-red-dark"
      >
        Back to home
      </Link>
    </div>
  )
}

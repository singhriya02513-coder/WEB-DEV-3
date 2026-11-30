import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/genres', label: 'Browse' },
  { to: '/moods', label: 'Moods' },
  { to: '/search', label: 'Search' },
  { to: '/watchlist', label: 'Watchlist' },
  { to: '/dashboard', label: 'Dashboard' },
]

function linkClass({ isActive }) {
  return `whitespace-nowrap border-b-2 px-1 pb-2 text-sm font-medium transition-colors ${
    isActive
      ? 'border-cine-red text-cine-text'
      : 'border-transparent text-cine-muted hover:text-cine-text'
  }`
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-cine-black/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-1">
          <span className="font-display text-2xl tracking-[0.2em] text-cine-text">CINEMATIC</span>
          <span className="mb-2 h-1.5 w-1.5 rounded-full bg-cine-red" />
        </Link>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden text-sm text-cine-muted sm:inline">{user.name}</span>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="rounded border border-cine-red/40 px-2 py-1 text-xs font-semibold text-cine-red hover:bg-cine-red/10"
                >
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="rounded bg-cine-elevated px-3 py-1.5 text-sm text-cine-text hover:bg-white/10"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm text-cine-muted hover:text-cine-text">
                Log in
              </Link>
              <Link
                to="/signup"
                className="rounded bg-cine-red px-3 py-1.5 text-sm font-semibold text-white hover:bg-cine-red-dark"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>

      <nav className="no-scrollbar mx-auto flex max-w-7xl gap-5 overflow-x-auto px-4 pb-1">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end} className={linkClass}>
            {link.label}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}

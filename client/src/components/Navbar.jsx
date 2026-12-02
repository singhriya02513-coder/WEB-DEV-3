import { useState } from 'react'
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

function desktopLinkClass({ isActive }) {
  return `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-all ${
    isActive
      ? 'bg-white/10 text-white shadow-sm'
      : 'text-cine-muted hover:bg-white/5 hover:text-cine-text'
  }`
}

function mobileLinkClass({ isActive }) {
  return `whitespace-nowrap border-b-2 px-1 pb-2 text-sm font-medium transition-colors ${
    isActive
      ? 'border-cine-red text-cine-text'
      : 'border-transparent text-cine-muted hover:text-cine-text'
  }`
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [quickSearch, setQuickSearch] = useState('')

  function handleLogout() {
    logout()
    navigate('/')
  }

  function handleQuickSearch(event) {
    event.preventDefault()
    const trimmed = quickSearch.trim()
    if (!trimmed) {
      navigate('/search')
      return
    }
    navigate(`/search?q=${encodeURIComponent(trimmed)}`)
    setQuickSearch('')
  }

  const initials = (user?.name || 'C')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-cine-black/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-4 lg:gap-7">
          <Link to="/" className="group flex shrink-0 items-center gap-1.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-cine-red font-display text-lg leading-none text-white shadow-sm shadow-cine-red/40 transition-transform group-hover:scale-105">
              C
            </span>
            <span className="font-display text-2xl tracking-[0.2em] text-cine-text">CINEMATIC</span>
            <span className="mb-2 h-1.5 w-1.5 rounded-full bg-cine-red" />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={desktopLinkClass}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <form onSubmit={handleQuickSearch} className="hidden xl:block">
            <div className="relative">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cine-muted"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                value={quickSearch}
                onChange={(event) => setQuickSearch(event.target.value)}
                placeholder="Quick search..."
                aria-label="Quick search movies"
                className="w-44 rounded-full border border-white/10 bg-cine-card/80 py-1.5 pl-8 pr-3 text-xs text-cine-text outline-none transition-all placeholder:text-cine-muted focus:w-56 focus:border-cine-red"
              />
            </div>
          </form>

          {user ? (
            <>
              <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-cine-card/70 py-1 pl-1.5 pr-3 sm:flex">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cine-red/20 text-[11px] font-semibold text-cine-red">
                  {initials}
                </span>
                <span className="whitespace-nowrap text-xs font-medium text-cine-text">{user.name}</span>
              </div>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="whitespace-nowrap rounded-full border border-cine-red/40 bg-cine-red/10 px-2.5 py-1 text-xs font-semibold text-cine-red transition-colors hover:bg-cine-red/20"
                >
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="whitespace-nowrap rounded-full border border-white/10 bg-cine-elevated px-3.5 py-1.5 text-xs font-medium text-cine-text transition-colors hover:border-white/25 hover:bg-white/10"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium text-cine-muted transition-colors hover:text-cine-text"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="whitespace-nowrap rounded-full bg-cine-red px-4 py-1.5 text-sm font-semibold text-white shadow-sm shadow-cine-red/30 transition-colors hover:bg-cine-red-dark"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>

      <nav className="no-scrollbar mx-auto flex max-w-7xl gap-5 overflow-x-auto px-4 pb-1 md:hidden">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end} className={mobileLinkClass}>
            {link.label}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}

import { useEffect, useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { api } from '../lib/api.js'
import Navbar from './Navbar.jsx'

export default function Layout() {
  const [apiHealth, setApiHealth] = useState(null)

  useEffect(() => {
    let active = true
    api('/health', { auth: false })
      .then((data) => {
        if (active) setApiHealth(data)
      })
      .catch(() => {
        if (active) setApiHealth({ status: 'offline' })
      })
    return () => {
      active = false
    }
  }, [])

  const isHealthy = apiHealth?.status === 'ok'
  const isDegraded = apiHealth?.status === 'degraded'

  return (
    <div className="flex min-h-screen flex-col bg-cine-black cine-spotlight">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-white/10 bg-cine-black/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs text-cine-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-display text-base tracking-[0.18em] text-cine-text">CINEMATIC</span>
              {apiHealth && (
                <span
                  title={`Database: ${apiHealth.dependencies?.database || 'unknown'} | TMDB: ${apiHealth.dependencies?.tmdb || 'unknown'}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-cine-card px-2 py-0.5 text-[11px]"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isHealthy ? 'bg-emerald-400' : isDegraded ? 'bg-amber-400' : 'bg-cine-red'
                    }`}
                  />
                  {isHealthy ? 'API Online' : isDegraded ? 'API Degraded' : 'API Offline'}
                </span>
              )}
            </div>
            <p>Curated movie discovery, mood matching, and personal watchlists.</p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link to="/genres" className="hover:text-cine-text">
              Browse
            </Link>
            <Link to="/moods" className="hover:text-cine-text">
              Moods
            </Link>
            <Link to="/search" className="hover:text-cine-text">
              Search
            </Link>
            <Link to="/watchlist" className="hover:text-cine-text">
              Watchlist
            </Link>
            <span className="text-white/20">|</span>
            <span>React, Express &amp; MongoDB</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

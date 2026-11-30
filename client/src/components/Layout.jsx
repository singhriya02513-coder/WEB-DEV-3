import { Outlet } from 'react-router-dom'
import Navbar from './Navbar.jsx'

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-cine-black">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-cine-muted sm:flex-row sm:items-center sm:justify-between">
          <span>Cinematic - a movie discovery project.</span>
          <span>Data from TMDB. Built with React, Express and MongoDB.</span>
        </div>
      </footer>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (user) navigate(from, { replace: true })
  }, [user, from, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-14">
      <div className="rounded-2xl border border-white/10 bg-cine-card/90 p-7 shadow-2xl backdrop-blur-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-cine-red">Welcome back</p>
        <h1 className="mt-2 font-display text-4xl tracking-wide">Log in to Cinematic</h1>
        <p className="mt-2 text-sm text-cine-muted">Your watchlist, reviews and recommendations are waiting.</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <label className="block text-sm">
            <span className="text-cine-muted">Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-cine-black px-3.5 py-2.5 text-cine-text outline-none transition-colors focus:border-cine-red"
            />
          </label>

          <label className="block text-sm">
            <span className="text-cine-muted">Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-cine-black px-3.5 py-2.5 text-cine-text outline-none transition-colors focus:border-cine-red"
            />
          </label>

          {error && <p className="rounded-lg bg-cine-red/10 px-3 py-2 text-sm text-cine-red">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-cine-red px-4 py-2.5 font-semibold text-white shadow-md shadow-cine-red/25 transition-colors hover:bg-cine-red-dark disabled:opacity-60"
          >
            {submitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setEmail('demo@cinematic.dev')
            setPassword('Demo12345')
          }}
          className="mt-4 w-full rounded-lg border border-white/10 bg-cine-elevated/60 px-3 py-2 text-center text-xs text-cine-muted transition-colors hover:border-white/25 hover:text-cine-text"
        >
          Fill demo account (demo@cinematic.dev / Demo12345)
        </button>

        <p className="mt-6 text-center text-sm text-cine-muted">
          New here?{' '}
          <Link to="/signup" className="font-medium text-cine-red hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  )
}

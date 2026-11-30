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
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.35em] text-cine-red">Welcome back</p>
      <h1 className="mt-2 font-display text-4xl tracking-wide">Log in to Cinematic</h1>
      <p className="mt-2 text-sm text-cine-muted">Your watchlist, reviews and recommendations are waiting.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <label className="block text-sm">
          <span className="text-cine-muted">Email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
            className="mt-1 w-full rounded border border-white/10 bg-cine-card px-3 py-2.5 text-cine-text outline-none focus:border-cine-red"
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
            className="mt-1 w-full rounded border border-white/10 bg-cine-card px-3 py-2.5 text-cine-text outline-none focus:border-cine-red"
          />
        </label>

        {error && <p className="rounded bg-cine-red/10 px-3 py-2 text-sm text-cine-red">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded bg-cine-red px-4 py-2.5 font-semibold text-white hover:bg-cine-red-dark disabled:opacity-60"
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
        className="mt-3 text-left text-xs text-cine-muted underline-offset-4 hover:text-cine-text hover:underline"
      >
        Use the demo account (demo@cinematic.dev / Demo12345)
      </button>

      <p className="mt-8 text-sm text-cine-muted">
        New here?{' '}
        <Link to="/signup" className="text-cine-red hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

export default function Signup() {
  const { user, register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (user) navigate('/', { replace: true })
  }, [user, navigate])

  function update(field) {
    return (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setSubmitting(true)
    try {
      await register(form.name, form.email, form.password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.35em] text-cine-red">Join Cinematic</p>
      <h1 className="mt-2 font-display text-4xl tracking-wide">Create your account</h1>
      <p className="mt-2 text-sm text-cine-muted">Rate movies, build watchlists and get matched by mood.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <label className="block text-sm">
          <span className="text-cine-muted">Name</span>
          <input
            value={form.name}
            onChange={update('name')}
            required
            minLength={2}
            autoComplete="name"
            className="mt-1 w-full rounded border border-white/10 bg-cine-card px-3 py-2.5 text-cine-text outline-none focus:border-cine-red"
          />
        </label>

        <label className="block text-sm">
          <span className="text-cine-muted">Email</span>
          <input
            type="email"
            value={form.email}
            onChange={update('email')}
            required
            autoComplete="email"
            className="mt-1 w-full rounded border border-white/10 bg-cine-card px-3 py-2.5 text-cine-text outline-none focus:border-cine-red"
          />
        </label>

        <label className="block text-sm">
          <span className="text-cine-muted">Password</span>
          <input
            type="password"
            value={form.password}
            onChange={update('password')}
            required
            minLength={8}
            autoComplete="new-password"
            className="mt-1 w-full rounded border border-white/10 bg-cine-card px-3 py-2.5 text-cine-text outline-none focus:border-cine-red"
          />
          <span className="mt-1 block text-xs text-cine-muted">At least 8 characters.</span>
        </label>

        {error && <p className="rounded bg-cine-red/10 px-3 py-2 text-sm text-cine-red">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded bg-cine-red px-4 py-2.5 font-semibold text-white hover:bg-cine-red-dark disabled:opacity-60"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-8 text-sm text-cine-muted">
        Already have an account?{' '}
        <Link to="/login" className="text-cine-red hover:underline">
          Log in
        </Link>
      </p>
    </div>
  )
}

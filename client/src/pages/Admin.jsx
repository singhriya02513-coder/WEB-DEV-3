import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import Spinner from '../components/Spinner.jsx'

export default function Admin() {
  const [analytics, setAnalytics] = useState(null)
  const [reports, setReports] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [analyticsData, reportsData, usersData] = await Promise.all([
        api('/admin/analytics'),
        api('/admin/reports?status=open'),
        api('/admin/users?limit=50'),
      ])
      setAnalytics(analyticsData)
      setReports(reportsData.items || [])
      setUsers(usersData.items || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function resolveReport(id, status) {
    try {
      await api(`/admin/reports/${id}`, { method: 'PATCH', body: { status } })
      setReports((current) => current.filter((report) => report._id !== id))
      setNotice(`Report ${status}`)
    } catch (err) {
      setNotice(err.message)
    }
  }

  async function updateUser(id, body) {
    try {
      const data = await api(`/admin/users/${id}`, { method: 'PATCH', body })
      setUsers((current) => current.map((user) => (user._id === id ? data.user : user)))
    } catch (err) {
      setNotice(err.message)
    }
  }

  if (loading) return <Spinner label="Loading admin tools" />
  if (error) return <p className="mx-auto max-w-6xl px-4 py-16 text-sm text-cine-red">{error}</p>

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <div>
        <h1 className="font-display text-4xl tracking-wide">Admin</h1>
        <p className="mt-1 text-sm text-cine-muted">Manage users, moderate reports and watch basic analytics.</p>
      </div>

      {notice && <p className="rounded bg-cine-red/10 px-3 py-2 text-sm text-cine-red">{notice}</p>}

      {analytics && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Users', value: analytics.totals.users },
            { label: 'Movies', value: analytics.totals.movies },
            { label: 'Reviews', value: analytics.totals.reviews },
            { label: 'Watchlist items', value: analytics.totals.watchlistItems },
            { label: 'Open reports', value: analytics.totals.openReports },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-white/10 bg-cine-card p-4">
              <p className="text-xs uppercase tracking-wide text-cine-muted">{stat.label}</p>
              <p className="mt-1 font-display text-3xl tracking-wide">{stat.value}</p>
            </div>
          ))}
        </div>
      )}

      <section>
        <h2 className="mb-3 font-display text-2xl tracking-wide">Open reports</h2>
        {reports.length === 0 ? (
          <p className="text-sm text-cine-muted">No open reports. The queue is clear.</p>
        ) : (
          <div className="space-y-3">
            {reports.map((report) => (
              <div key={report._id} className="rounded-xl border border-white/10 bg-cine-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">
                      {report.reason}
                      <span className="ml-2 rounded bg-cine-elevated px-1.5 py-0.5 text-xs text-cine-muted">
                        {report.targetType}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-cine-muted">
                      Reported by {report.reporter?.name || 'unknown'}
                      {report.details ? ` - ${report.details}` : ''}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => resolveReport(report._id, 'resolved')}
                      className="rounded bg-cine-red px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveReport(report._id, 'dismissed')}
                      className="rounded border border-white/10 px-3 py-1.5 text-xs text-cine-muted hover:text-cine-text"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-2xl tracking-wide">Users</h2>
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="min-w-full divide-y divide-white/5 text-sm">
            <thead className="bg-cine-card text-left text-xs uppercase tracking-wide text-cine-muted">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((user) => (
                <tr key={user._id} className="bg-cine-black/40">
                  <td className="px-4 py-3">{user.name}</td>
                  <td className="px-4 py-3 text-cine-muted">{user.email}</td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-cine-elevated px-2 py-0.5 text-xs">{user.role}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={user.isActive ? 'text-emerald-400' : 'text-cine-red'}>
                      {user.isActive ? 'active' : 'disabled'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateUser(user._id, { role: user.role === 'admin' ? 'user' : 'admin' })
                        }
                        className="rounded border border-white/10 px-2 py-1 text-xs hover:text-cine-red"
                      >
                        {user.role === 'admin' ? 'Make user' : 'Make admin'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateUser(user._id, { isActive: !user.isActive })}
                        className="rounded border border-white/10 px-2 py-1 text-xs hover:text-cine-red"
                      >
                        {user.isActive ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {analytics?.topGenres?.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-2xl tracking-wide">Catalog by genre</h2>
          <div className="flex flex-wrap gap-2">
            {analytics.topGenres.map((genre) => (
              <span key={genre.genre} className="rounded-full border border-white/10 px-3 py-1 text-xs text-cine-muted">
                {genre.genre}: {genre.count}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

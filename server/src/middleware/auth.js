import User from '../models/User.js'
import { verifyToken } from '../utils/jwt.js'
import { forbidden, unauthorized } from '../utils/httpError.js'

function extractToken(req) {
  const header = req.headers.authorization || ''
  if (!header.startsWith('Bearer ')) return null
  return header.slice(7).trim()
}

export async function protect(req, res, next) {
  const token = extractToken(req)
  if (!token) return next(unauthorized())

  try {
    const payload = verifyToken(token)
    const user = await User.findById(payload.sub)
    if (!user || !user.isActive) return next(unauthorized('Account is not active'))
    req.user = user
    next()
  } catch {
    next(unauthorized('Invalid or expired token'))
  }
}

export function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return next(forbidden('Admin access required'))
  next()
}

export function optionalAuth(req, res, next) {
  const token = extractToken(req)
  if (!token) return next()

  try {
    const payload = verifyToken(token)
    User.findById(payload.sub)
      .then((user) => {
        if (user?.isActive) req.user = user
        next()
      })
      .catch(() => next())
  } catch {
    next()
  }
}

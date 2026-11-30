import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import User from '../models/User.js'
import { protect } from '../middleware/auth.js'
import { signToken } from '../utils/jwt.js'
import { HttpError, unauthorized } from '../utils/httpError.js'

const router = Router()

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
})

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
})

const preferencesSchema = z.object({
  favoriteGenres: z.array(z.string()).optional(),
  dislikedGenres: z.array(z.string()).optional(),
  preferredLanguages: z.array(z.string()).optional(),
  favoriteMoods: z.array(z.string()).optional(),
})

router.post('/register', async (req, res) => {
  const data = registerSchema.parse(req.body)
  const email = data.email.toLowerCase()

  const exists = await User.exists({ email })
  if (exists) throw new HttpError(409, 'Email is already registered')

  const passwordHash = await bcrypt.hash(data.password, 12)
  const user = await User.create({ name: data.name, email, passwordHash })

  res.status(201).json({ token: signToken(user), user })
})

router.post('/login', async (req, res) => {
  const data = loginSchema.parse(req.body)

  const user = await User.findOne({ email: data.email.toLowerCase() }).select('+passwordHash')
  if (!user || !user.isActive) throw unauthorized('Invalid email or password')

  const valid = await bcrypt.compare(data.password, user.passwordHash)
  if (!valid) throw unauthorized('Invalid email or password')

  res.json({ token: signToken(user), user })
})

router.get('/me', protect, async (req, res) => {
  res.json({ user: req.user })
})

router.patch('/me/preferences', protect, async (req, res) => {
  const data = preferencesSchema.parse(req.body)

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        ...(data.favoriteGenres ? { 'preferences.favoriteGenres': data.favoriteGenres } : {}),
        ...(data.dislikedGenres ? { 'preferences.dislikedGenres': data.dislikedGenres } : {}),
        ...(data.preferredLanguages ? { 'preferences.preferredLanguages': data.preferredLanguages } : {}),
        ...(data.favoriteMoods ? { 'preferences.favoriteMoods': data.favoriteMoods } : {}),
      },
    },
    { new: true },
  )

  res.json({ user })
})

export default router

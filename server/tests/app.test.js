import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import app from '../src/app.js'
import { genresForMood, moodsForGenres } from '../src/services/moods.js'
import { slugify } from '../src/utils/slug.js'

let server
let baseUrl

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      baseUrl = `http://127.0.0.1:${port}`
      resolve()
    })
  })
})

after(async () => {
  if (!server) return
  await new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()))
  })
})

describe('Cinematic API endpoints', () => {
  it('GET / returns API metadata pointing to /api/health', async () => {
    const res = await fetch(`${baseUrl}/`)
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.equal(body.name, 'Cinematic API')
    assert.equal(body.status, 'ok')
    assert.equal(body.health, '/api/health')
    assert.equal(body.api, '/api')
  })

  it('GET /api/health returns service diagnostics', async () => {
    const res = await fetch(`${baseUrl}/api/health`)
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.equal(body.service, 'cinematic-api')
    assert.ok(['ok', 'degraded'].includes(body.status))
    assert.equal(typeof body.uptime, 'number')
    assert.ok(Date.parse(body.timestamp))
    assert.ok(['connected', 'disconnected', 'connecting', 'disconnecting'].includes(body.dependencies.database))
    assert.ok(['configured', 'seed-fallback'].includes(body.dependencies.tmdb))
  })

  it('GET /api/health?strict=true returns 503 when MongoDB is disconnected', async () => {
    const res = await fetch(`${baseUrl}/api/health?strict=true`)
    assert.equal(res.status, 503)
    const body = await res.json()
    assert.equal(body.status, 'degraded')
  })

  it('GET /api/genres/moods lists mood mappings', async () => {
    const res = await fetch(`${baseUrl}/api/genres/moods`)
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.ok(Array.isArray(body.moods))
    assert.ok(body.moods.some((entry) => entry.mood === 'thriller'))
  })

  it('GET /api/dashboard requires authentication', async () => {
    const res = await fetch(`${baseUrl}/api/dashboard`)
    assert.equal(res.status, 401)
    const body = await res.json()
    assert.ok(body.error?.message)
  })

  it('returns 404 JSON for unknown routes', async () => {
    const res = await fetch(`${baseUrl}/api/unknown-route`)
    assert.equal(res.status, 404)
    const body = await res.json()
    assert.match(body.error?.message, /not found/i)
  })
})

describe('Mood & slug utilities', () => {
  it('maps genres to matching moods', () => {
    const moods = moodsForGenres(['Thriller', 'Mystery'])
    assert.ok(moods.includes('thriller'))
    assert.ok(moods.includes('mystery'))
    assert.deepEqual(genresForMood('sci-fi'), ['Science Fiction', 'Adventure'])
  })

  it('slugifies genre names cleanly', () => {
    assert.equal(slugify('Science Fiction'), 'science-fiction')
    assert.equal(slugify('  Action & Adventure! '), 'action-adventure')
  })
})

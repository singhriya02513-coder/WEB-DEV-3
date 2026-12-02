# Cinematic API Contract

Base URL: `http://localhost:5000/api`

All responses are JSON. Authenticated requests send `Authorization: Bearer <token>`.

## Errors

Every error uses one shape:

```json
{ "error": { "message": "Human readable message", "details": "optional" } }
```

| Status | Meaning |
| ------ | ------- |
| 400 | Validation / bad input |
| 401 | Missing or invalid token |
| 403 | Logged in but not allowed |
| 404 | Not found |
| 409 | Duplicate (email, review per movie, report) |
| 502 | Upstream TMDB failure |
| 503 | TMDB not configured |

## Auth

### POST /auth/register
```json
{ "name": "Ada", "email": "ada@example.com", "password": "secret123" }
```
`201` -> `{ "token": "...", "user": { "_id", "name", "email", "role", "preferences" } }`

### POST /auth/login
```json
{ "email": "demo@cinematic.dev", "password": "Demo12345" }
```
`200` -> `{ "token": "...", "user": {...} }`

### GET /auth/me  (auth)
`200` -> `{ "user": {...} }`

### PATCH /auth/me/preferences  (auth)
```json
{
  "favoriteGenres": ["Thriller"],
  "dislikedGenres": ["Horror"],
  "preferredLanguages": ["en"],
  "favoriteMoods": ["thriller"]
}
```
`200` -> `{ "user": {...} }`

## Genres

### GET /genres
`200` -> `{ "genres": [{ "id": 28, "name": "Action" }] }` (cached into MongoDB)

### GET /genres/moods
`200` -> `{ "moods": [{ "mood": "thriller", "genres": ["Thriller", "Mystery", "Crime"] }] }`

## Movies

List responses share `{ "page", "totalPages", "results": [Movie] }`.
`Movie` = `{ tmdbId, title, overview, posterPath, backdropPath, year, voteAverage, language, genres, moods, ... }`.

| Method | Path | Notes |
| ------ | ---- | ----- |
| GET | /movies/trending?page=1 | TMDB weekly trending |
| GET | /movies/popular?page=1 | TMDB popular |
| GET | /movies/upcoming?page=1 | TMDB upcoming |
| GET | /movies/now-playing?page=1 | TMDB now playing |
| GET | /movies/top-rated?page=1 | TMDB top rated |
| GET | /movies/search?q=alien&page=1 | TMDB search |
| GET | /movies/genre/:genreId?page=1 | TMDB discover by genre |
| GET | /movies/db?page=1&limit=20&genre=&mood=&language= | Stored MongoDB catalog |

### GET /movies/:id
`:id` is either the Mongo `_id` or the TMDB id. Fetches from MongoDB and syncs missing details from TMDB.

`200` -> `{ "movie": {...full details incl. cast, director, trailerKey, keywords} }`

### GET /movies/:id/similar
`200` -> `{ "base": Movie, "items": [ { ...Movie, "score", "breakdown" } ] }`

## Recommendations  (auth)

### GET /recommendations?mood=thriller&limit=20
`200`
```json
{
  "weights": { "genre": 0.4, "rating": 0.25, "keywords": 0.2, "language": 0.1, "year": 0.05 },
  "coldStart": false,
  "mood": "thriller",
  "moodGenres": ["Thriller", "Mystery", "Crime"],
  "profile": { "topGenres": [], "preferredLanguages": [], "targetRating": 8.2, "targetYear": 2021 },
  "items": [ { "tmdbId": 900001, "title": "Neon Requiem", "score": 0.83, "breakdown": {} } ]
}
```

### GET /recommendations/similar/:movieId
`200` -> `{ "base": Movie, "items": [...] }`

### GET /recommendations/weights
`200` -> `{ "weights": {...} }`

## Watchlist  (auth)

### GET /watchlist?status=planned|watching|watched
`200` -> `{ "items": [ { "_id", "movie": Movie, "status", "rating", "notes", "watchedAt" } ] }`

### POST /watchlist
```json
{ "movieId": "<mongoId or tmdbId>", "status": "planned", "rating": 8, "notes": "later" }
```
`201` -> `{ "item": {...} }`

### PATCH /watchlist/:id
```json
{ "status": "watched", "rating": 9, "notes": "great" }
```
`rating: null` clears the rating. `200` -> `{ "item": {...} }`

### DELETE /watchlist/:id
`204`

### GET /watchlist/history
`200` -> `{ "items": [ { "_id", "movie": Movie, "watchedAt", "progressMinutes" } ] }`

### POST /watchlist/history
```json
{ "movieId": "900001", "progressMinutes": 30 }
```
`201` -> `{ "item": {...} }`

### DELETE /watchlist/history/:id
`204`

## Collections  (auth)

| Method | Path | Body |
| ------ | ---- | ---- |
| GET | /collections | - |
| POST | /collections | `{ name, description?, isPublic? }` |
| PATCH | /collections/:id | `{ name?, description?, isPublic? }` |
| DELETE | /collections/:id | - |
| POST | /collections/:id/movies | `{ movieId }` |
| DELETE | /collections/:id/movies/:movieId | - |

## Reviews

### GET /reviews/movie/:movieId  (optional auth)
`200` -> `{ "movieId", "count", "items": [ { "_id", "rating", "title", "body", "user": { "name", "avatarUrl" }, "likeCount", "liked" } ] }`

### POST /reviews/movie/:movieId  (auth)
```json
{ "rating": 9, "title": "Loved it", "body": "Atmospheric and tense." }
```
`201` -> `{ "review": {...} }` (409 if the user already reviewed this movie)

### PATCH /reviews/:id  (auth, owner)
Same body, partial. `200` -> `{ "review": {...} }`

### DELETE /reviews/:id  (auth, owner or admin)
`204`

### POST /reviews/:id/like  (auth)
`200` -> `{ "liked": true, "likeCount": 4 }` (toggles)

### POST /reviews/:id/report  (auth)
```json
{ "reason": "harassment", "details": "optional" }
```
`201` -> `{ "report": {...} }`

## Dashboard  (auth)

### GET /dashboard
Built with an aggregation pipeline (`$lookup`, `$unwind`, `$group`, `$avg`) as the MongoDB replacement for the SQL view.

`200`
```json
{
  "totals": { "watchlist": 8, "byStatus": { "planned": 2, "watching": 0, "watched": 6 }, "collections": 1, "history": 0 },
  "ratings": { "average": 8.67, "ratedCount": 6, "highest": 10, "lowest": 8 },
  "topGenres": [ { "genre": "Thriller", "count": 3, "avgRating": 8.33 } ],
  "topRated": [ Movie ],
  "recentHistory": [],
  "recentReviews": []
}
```

## Admin  (auth + admin role)

| Method | Path | Body / Notes |
| ------ | ---- | ------------ |
| GET | /admin/users?page=1&limit=20&q= | List/search users |
| PATCH | /admin/users/:id | `{ role?, isActive? }` |
| DELETE | /admin/users/:id | Removes related activity |
| GET | /admin/movies?page=1&limit=20&q= | List/search stored movies |
| DELETE | /admin/movies/:id | Removes related activity |
| GET | /admin/reports?status=open | Reported content queue |
| PATCH | /admin/reports/:id | `{ status, resolutionNote? }` (resolving a review report hides it) |
| GET | /admin/analytics | Counts, rating distribution, top genres |
| POST | /admin/sync/trending | `{ "pages": 2 }` -> syncs TMDB trending + popular into MongoDB |

## Health

### GET /health
Pass `?strict=true` to return `503` if MongoDB is disconnected (useful for CI/deployment readiness probes).

`200` ->
```json
{
  "service": "cinematic-api",
  "status": "ok",
  "uptime": 12,
  "timestamp": "2026-12-02T04:50:00.000Z",
  "dependencies": {
    "database": "connected",
    "tmdb": "seed-fallback"
  }
}
```

## Demo accounts (from `npm run seed`)

- `admin@cinematic.dev` / `Admin12345` (admin)
- `demo@cinematic.dev` / `Demo12345` (user)

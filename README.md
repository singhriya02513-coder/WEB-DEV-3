# Cinematic

A full-stack movie discovery, mood-matching, watchlist, and review platform built with **React**, **Vite**, **Tailwind CSS**, **Express**, and **MongoDB**.

## Features

- **Curated Discovery**: Featured hero carousel, trending/popular/upcoming shelves, genre browsing, and debounced search.
- **Mood Matching & Recommendations**: Maps user moods (e.g., `thriller`, `sci-fi`, `feel-good`) to genres and ranks titles by user ratings, keywords, language, and year.
- **Watchlist & Reviews**: Save titles (`planned`, `watching`, `watched`), rate 1–10, write and like reviews.
- **Personal Dashboard**: MongoDB aggregation pipelines summarize watchlist stats, top genres, rating averages, and recent activity.
- **Admin Moderation**: Manage users, resolve/dismiss content reports, and inspect catalog analytics.
- **TMDB + Offline Seed Fallback**: Works with a live TMDB API key/token or standalone with the seeded MongoDB catalog.

## Project Structure

```text
├── .github/workflows/ci.yml   # GitHub Actions CI pipeline (lint, build, tests, seed & smoke test)
├── client/                    # React + Vite + Tailwind CSS v4 frontend
├── server/                    # Express 5 + Mongoose REST API
└── docs/api-contract.md       # REST API contract
```

## Quick Start

### 1. Backend (`server/`)

```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```

API runs on `http://localhost:5000` (health check at `GET /api/health`).

### 2. Frontend (`client/`)

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Client runs on `http://localhost:5173`.

## Demo Accounts (after `npm run seed`)

- **User**: `demo@cinematic.dev` / `Demo12345`
- **Admin**: `admin@cinematic.dev` / `Admin12345`

## CI Pipeline

The workflow in [ci.yml](.github/workflows/ci.yml) runs on pushes and pull requests to `main`/`master`:
1. **Client**: Installs dependencies, runs ESLint (`npm run lint`), builds the production bundle (`npm run build`), and uploads `client/dist`.
2. **Server**: Starts a MongoDB 7 service container, checks syntax (`npm run check`), runs automated tests (`npm test`), seeds the database (`npm run seed`), and smoke-tests `GET /api/health?strict=true` and `GET /api/movies/db`.

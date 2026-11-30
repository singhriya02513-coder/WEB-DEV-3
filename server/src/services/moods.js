// Maps a "mood" to the TMDB genre names it should surface.
export const MOOD_GENRES = {
  thriller: ['Thriller', 'Mystery', 'Crime'],
  scary: ['Horror', 'Thriller'],
  horror: ['Horror', 'Thriller'],
  romance: ['Romance', 'Drama'],
  comedy: ['Comedy'],
  'feel-good': ['Comedy', 'Family', 'Romance'],
  action: ['Action', 'Adventure'],
  adventure: ['Adventure', 'Action'],
  'sci-fi': ['Science Fiction', 'Adventure'],
  scifi: ['Science Fiction', 'Adventure'],
  fantasy: ['Fantasy', 'Adventure'],
  drama: ['Drama'],
  mystery: ['Mystery', 'Thriller'],
  family: ['Family', 'Animation'],
  animation: ['Animation', 'Family'],
  documentary: ['Documentary'],
  inspiring: ['Drama', 'History'],
  dark: ['Thriller', 'Crime', 'Mystery', 'Horror'],
  musical: ['Music'],
}

export const MOODS = Object.keys(MOOD_GENRES)

export function normalizeMood(mood) {
  return String(mood || '').trim().toLowerCase()
}

export function genresForMood(mood) {
  return MOOD_GENRES[normalizeMood(mood)] || []
}

// Reverse lookup: which moods does a set of genres satisfy?
export function moodsForGenres(genres = []) {
  const matched = new Set()
  for (const [mood, moodGenres] of Object.entries(MOOD_GENRES)) {
    if (genres.some((g) => moodGenres.includes(g))) matched.add(mood)
  }
  return [...matched]
}

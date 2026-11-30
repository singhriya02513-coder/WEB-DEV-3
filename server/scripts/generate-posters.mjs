import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { MOVIES } from '../src/seed/data/movies.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.resolve(here, '../../client/public/posters')

const PALETTES = [
  ['#1a1014', '#3a0d14', '#e23b45'],
  ['#0c1620', '#0e2c3f', '#39a0c9'],
  ['#1a120c', '#3a2410', '#e0a03a'],
  ['#0d1a14', '#0f3324', '#3fc98a'],
  ['#160d1a', '#2e1038', '#a45cd6'],
  ['#101018', '#1d2140', '#5c78e0'],
  ['#1a0e16', '#3a1024', '#e05585'],
  ['#101a1a', '#0f3030', '#3fd6c9'],
  ['#1a1a0c', '#343410', '#c9c93f'],
  ['#1a0c0c', '#3a1414', '#e23b45'],
  ['#0c141a', '#102a3a', '#3f9ce0'],
  ['#14101a', '#241a3a', '#7a5ce0'],
  ['#1a1410', '#3a2418', '#e08a3a'],
  ['#0c1a12', '#143a20', '#3fe062'],
  ['#1a0c18', '#3a1030', '#e03fa0'],
  ['#101418', '#1e2a30', '#5ca0b8'],
]

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function wrapTitle(title, maxChars) {
  const words = title.split(/\s+/)
  const lines = []
  let line = ''

  for (const word of words) {
    if (!line) {
      line = word
    } else if (`${line} ${word}`.length <= maxChars) {
      line += ` ${word}`
    } else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)

  return lines.slice(0, 3)
}

function poster(movie, [c1, c2, accent]) {
  const lines = wrapTitle(movie.title, 12)
  const titleBlock = lines
    .map((line, index) => {
      const y = 500 + index * 58
      return `<text x="42" y="${y}" font-family="Arial Black, Impact, sans-serif" font-size="54" font-weight="900" fill="#f2f2f2">${escapeXml(line)}</text>`
    })
    .join('\n  ')

  const metaY = 500 + lines.length * 58 + 18
  const meta = `${movie.year} - ${movie.voteAverage.toFixed(1)}/10 - ${movie.genres.slice(0, 2).join(' / ')}`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750" role="img" aria-label="${escapeXml(movie.title)} poster">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.7" cy="0.2" r="0.8">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b0b0d" stop-opacity="0"/>
      <stop offset="100%" stop-color="#0b0b0d" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="500" height="750" fill="url(#bg)"/>
  <rect width="500" height="750" fill="url(#glow)"/>
  <g opacity="0.08" stroke="#ffffff" stroke-width="1">
    <circle cx="380" cy="150" r="120" fill="none"/>
    <circle cx="380" cy="150" r="170" fill="none"/>
    <circle cx="380" cy="150" r="220" fill="none"/>
  </g>
  <text x="330" y="270" font-family="Arial Black, Impact, sans-serif" font-size="260" font-weight="900" fill="#ffffff" opacity="0.05">${escapeXml(movie.title[0])}</text>
  <rect x="42" y="58" width="64" height="8" fill="#d81f26"/>
  <text x="42" y="120" font-family="Arial, Helvetica, sans-serif" font-size="18" letter-spacing="8" fill="#9a9aa3">CINEMATIC</text>
  <rect y="330" width="500" height="420" fill="url(#fade)"/>
  ${titleBlock}
  <text x="42" y="${metaY}" font-family="Arial, Helvetica, sans-serif" font-size="17" fill="#9a9aa3">${escapeXml(meta)}</text>
  <rect x="42" y="${metaY + 22}" width="120" height="3" fill="${accent}"/>
</svg>
`
}

function backdrop(movie, [c1, c2, accent]) {
  const lines = wrapTitle(movie.title, 18)
  const titleBlock = lines
    .map((line, index) => {
      const y = 330 + index * 86
      return `<text x="80" y="${y}" font-family="Arial Black, Impact, sans-serif" font-size="82" font-weight="900" fill="#f2f2f2">${escapeXml(line)}</text>`
    })
    .join('\n  ')

  const metaY = 330 + lines.length * 86 + 10

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720" role="img" aria-label="${escapeXml(movie.title)} backdrop">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.72" cy="0.28" r="0.7">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="left" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#0b0b0d" stop-opacity="0.92"/>
      <stop offset="65%" stop-color="#0b0b0d" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="#0b0b0d" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#bg)"/>
  <rect width="1280" height="720" fill="url(#glow)"/>
  <g opacity="0.1" stroke="#ffffff" fill="none">
    <circle cx="1010" cy="220" r="180" stroke-width="2"/>
    <circle cx="1010" cy="220" r="250" stroke-width="1.5"/>
    <circle cx="1010" cy="220" r="320" stroke-width="1"/>
  </g>
  <text x="900" y="420" font-family="Arial Black, Impact, sans-serif" font-size="420" font-weight="900" fill="#ffffff" opacity="0.05">${escapeXml(movie.title[0])}</text>
  <rect width="1280" height="720" fill="url(#left)"/>
  <rect x="80" y="90" width="70" height="8" fill="#d81f26"/>
  <text x="80" y="140" font-family="Arial, Helvetica, sans-serif" font-size="18" letter-spacing="10" fill="#9a9aa3">CINEMATIC</text>
  ${titleBlock}
  <text x="80" y="${metaY}" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="#9a9aa3">${escapeXml(
    `${movie.year} - ${movie.voteAverage.toFixed(1)}/10 - ${movie.genres.join(' / ')}`,
  )}</text>
  <text x="80" y="680" font-family="Arial, Helvetica, sans-serif" font-size="14" letter-spacing="4" fill="#5c5c66">THE CINEMATIC COLLECTION</text>
</svg>
`
}

fs.mkdirSync(outDir, { recursive: true })

MOVIES.forEach((movie, index) => {
  const palette = PALETTES[index % PALETTES.length]
  fs.writeFileSync(path.join(outDir, `${movie.tmdbId}.svg`), poster(movie, palette))
  fs.writeFileSync(path.join(outDir, `${movie.tmdbId}-backdrop.svg`), backdrop(movie, palette))
})

console.log(`Wrote ${MOVIES.length * 2} images to ${outDir}`)

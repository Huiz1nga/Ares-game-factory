// Browser entry point. Only offline, precomputed measurements, no thumbnails.
import {rows} from './facts.mjs'
const byId = new Map(rows.map(row => [row[0], row]))

export function paletteFor(record) {
  if (!record || !Number.isSafeInteger(record.steamId)) return null
  const row = byId.get(record.id)
  if (!row || row[1] !== record.steamId) return null
  const [, app, colors, light, chroma, contrast, temperature, digest] = row
  return {
    colors: colors.slice(), light, chroma, contrast, temperature,
    samples: 1, source: 'https://store.steampowered.com/app/' + app + '/',
    digest, kind: 'screens'
  }
}

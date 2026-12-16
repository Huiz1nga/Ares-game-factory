// RGB555 bins are counts without pixel positions. Never synthesize a swatch
// between two distant hues. All three swatches belong to occupied bins.
const byte = x => (x << 3) | (x >> 2)
const whole = (x, lo, hi) => Number.isSafeInteger(x) && lo <= x && x <= hi
const fixed = x => Math.round(x * 1e4) / 1e4 || 0
const hex = v => v.toString(16).padStart(2, '0')
function check(ok, field) {
  if (!ok) throw Error('Invalid measurement: ' + field)
}

export function percentile(histogram, n, p) {
  const threshold = Math.ceil(n * p)
  let count = 0
  for (let i = 0; i < histogram.length; i++) {
    count += histogram[i]
    if (count >= threshold) return i
  }
  throw Error('Incomplete histogram')
}

function validatedBins({width, height, n, edge, bins, histogram, light, chroma, warm}) {
  check(whole(width, 60, 116) && whole(height, 36, 66), 'thumbnail size')
  check(Array.isArray(edge) && edge.length === 2 && whole(edge[0], 0, Math.floor(width / 5))
    && whole(edge[1], 0, Math.floor(height / 5)), 'edge')
  check(whole(n, 1500, width * height) && n === (width - 2*edge[0]) * (height - 2*edge[1]), 'area')
  check(whole(light, 0, n*255*10000) && whole(chroma, 0, n*255) && whole(warm, -chroma, chroma), 'sums')
  check(Array.isArray(histogram) && histogram.length === 256
    && histogram.every(v => whole(v, 0, n)) && histogram.reduce((a,b) => a+b, 0) === n, 'luma distribution')
  check(Math.abs(histogram.reduce((s,c,i) => s+c*i*10000,0) - light) <= n*5000, 'luma rounding')
  check(histogram.slice(0,6).reduce((a,b) => a+b) <= .94*n &&
    histogram.slice(-6).reduce((a,b) => a+b) <= .94*n, 'blank')
  check(Array.isArray(bins) && bins.length >= 6 && bins.length <= n*2 && bins.length%2 === 0, 'RGB bins')
  const entries = []
  let previous = -1, count = 0, approxY = 0, approxC = 0, approxT = 0
  for (let i=0; i<bins.length; i+=2) {
    const key = bins[i], mass = bins[i+1]
    check(whole(key, previous+1, 32767) && whole(mass, 1, n*.97), 'RGB key or mass')
    previous = key
    const r = byte(key>>10), g = byte(key>>5 & 31), b = byte(key & 31)
    const y = 2126*r + 7152*g + 722*b
    const c = Math.max(r,g,b) - Math.min(r,g,b)
    const group = ((r>>5)<<6) | ((g>>5)<<3) | (b>>5)
    entries.push({r,g,b,y,c,group,key,mass})
    count += mass
    approxY += mass*y
    approxC += mass*c
    approxT += mass*(r-b)
  }
  check(count === n && Math.abs(light-approxY) <= n*7*10000
    && Math.abs(chroma-approxC) <= n*14 && Math.abs(warm-approxT) <= n*14, 'RGB consistency')
  return entries.sort((a,b) => a.y-b.y || a.key-b.key)
}

// Trim near-black/white tails, then find the largest RGB333 family in a
// luminance band. Within the family choose the actual RGB555 sample nearest
// the weighted center. A mild chroma bonus in highlights retains accents.
function band(entries, start, end, highlight) {
  const groups = new Map()
  let before = 0
  for (const bin of entries) {
    const after = before + bin.mass
    const mass = Math.min(after,end) - Math.max(before,start)
    before = after
    if (mass <= 0) continue
    if (!groups.has(bin.group)) groups.set(bin.group, {r:0,g:0,b:0,m:0,score:0,members:[]})
    const g = groups.get(bin.group)
    g.r += bin.r * mass
    g.g += bin.g * mass
    g.b += bin.b * mass
    g.m += mass
    g.score += mass * (highlight ? 255 + bin.c : 255)
    g.members.push(bin)
    if (after >= end) break
  }
  let best
  for (const g of groups.values()) if (!best || g.score > best.score) best = g
  let distance = Infinity, chosen
  for (const v of best.members) {
    const d = (v.r*best.m-best.r)**2 + (v.g*best.m-best.g)**2 + (v.b*best.m-best.b)**2
    if (d < distance) { distance = d; chosen = v }
  }
  return chosen
}

export function measure(stats) {
  const entries = validatedBins(stats)
  const {n,light,chroma,warm,histogram} = stats
  const rank = p => Math.round(n*p)
  const a = band(entries,rank(.03),rank(.28),false)
  const b = band(entries,rank(.37),rank(.65),false)
  const c = band(entries,rank(.78),rank(.98),true)
  // A flat scene may put the same bin in two bands. Keep this observation.
  return {
    colors: [a,b,c].map(t => '#'+hex(t.r)+hex(t.g)+hex(t.b)),
    light: fixed(light/(n*255*10000)), chroma: fixed(chroma/(n*255)),
    contrast: fixed((percentile(histogram,n,.90)-percentile(histogram,n,.10))/255),
    temperature: fixed(warm/(n*255))
  }
}

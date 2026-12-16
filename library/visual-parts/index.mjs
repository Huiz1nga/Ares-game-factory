// Offline, previously verified catalog records only. No dependency on the
// renderer or its choice of colors. Never return a fallback when evidence is absent.
import {rows} from './facts.mjs'
import {shapes,stamp} from './model.mjs'
const byId = new Map(rows.map(row=>[row[0],row]))

export function sceneryFor(record) {
  const row = byId.get(record?.id)
  if (!row || record.steamId!==row[1] || stamp(record)!==row[2]) return null
  const [,app,,code,field,at,size] = row
  const [motif,cue,description] = shapes[code]
  const source = field==='store' ? 'https://store.steampowered.com/app/'+app+'/' : record.url
  return {
    motif, evidence:{field,at,size}, cue,
    summary:description+'，光色另取，镜头和视角沿用本局设置。',
    source
  }
}

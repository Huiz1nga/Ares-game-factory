// Offline builder input only. Use the exact admission gate of the current lighting
// module. The text matcher receives no palette values, tags about gameplay or IDs.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../live-catalog.mjs'
import {matches} from '../semantics/extract.mjs'
import {lighting} from '../../fusion/weave/color.mjs'
import {veto} from './guard.mjs'
import {inspectScene} from './extract.mjs'

export const digest = text => createHash('sha256').update(text).digest('hex')
export function articleValid(r, a) {
  return !!a && a.lang==='english' && [a.name,a.summary,a.description].every(s=>typeof s==='string')
    && matches(r,a) && a.digest===digest([a.name,a.summary,a.description].join('\n'))
}

export function sourceOf(r, field) {
  const store = 'https://store.steampowered.com/app/'+r.steamId+'/'
  if (field==='store') return store
  let u
  try { u = new URL(r.url) } catch { return null }
  if (u.protocol!=='https:' || u.username || u.password || u.port) return null
  if (u.hostname==='store.steampowered.com') return r.url.startsWith(store) ? r.url : null
  const publishers = ['www.playstation.com','www.ea.com','www.minecraft.net','www.halowaypoint.com',
    'www.oncehuman.game','www.konami.com','news.xbox.com','zzz.mihoyo.com','mc.kurogames.com',
    'infinitynikki.infoldgames.com','summonerswar.com']
  return publishers.includes(u.hostname) ? r.url : null
}

export function inputText(r,a,field,at) {
  if(field==='art')return r.art[at]
  if(field==='summary')return r.summary
  if(field==='store')return a.summary+'\n'+a.description
  throw new Error('Unknown evidence field')
}

export function* corpus({initial=false}={}) {
  const seen = new Set()
  for(const r of records) {
    const light = lighting(r)
    if(!light)continue
    if(seen.has(r.id)||!Number.isSafeInteger(r.steamId)||r.steamId<1)throw new Error('Invalid catalog key')
    seen.add(r.id)
    const url = new URL('../../.local/semantics/english-'+r.steamId+'.json', import.meta.url)
    const a = JSON.parse(readFileSync(url,'utf8'))
    if(!articleValid(r,a))throw new Error('Missing or invalid English cache for app '+r.steamId)
    const result = inspectScene({art:r.art,summary:r.summary},{summary:a.summary,description:a.description})
    if(result.choice && !sourceOf(r,result.choice.field)) {
      result.status='source'
      result.choice=null
    }
    const guard=veto(r,a,result.choice)
    if(!initial&&guard){
      result.choice=null
      result.status='veto'
    }
    yield {r,a,light,guard,...result}
  }
}

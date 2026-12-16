import {sources} from './sources.mjs'
import {describe} from './rules.mjs'

// No profile updates, no implicit picks. Only the finite, checked-in list is served.
const archive = structuredClone(sources)
function same(a,b) {
  return Boolean(a && b && a.id === b.id && Number.isInteger(a.steamId) &&
    a.steamId === b.steamId && a.en === b.en && a.title === b.title)
}

export function intentCues(record, current = null) {
  const items=[]
  for (const paragraph of archive) {
    if (!same(paragraph,record)) continue
    for (const hit of paragraph.hits) {
      const item=describe(hit.code)
      if (!item) continue
      let comparison='question'
      if (item.bridge) {
        const key=item.bridge.pick.slice(1)
        const family=key.split('.')[0]+'.'
        const known=Array.isArray(current) && current.every(k=>typeof k==='string')
        comparison=!known ? 'unknown' : current.includes(key) ? 'same' :
          current.some(k=>k.startsWith(family)) ? 'related' : 'different'
      }
      const {source,line,sha256,units}=paragraph
      items.push({...item,comparison,evidence:structuredClone({source,line,sha256,units,spans:hit.spans})})
    }
  }
  return {auto:false,decision:items.length?'confirm':'needs_input',items}
}


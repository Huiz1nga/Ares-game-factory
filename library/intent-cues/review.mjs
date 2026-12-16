// Reads one public, title-checked paragraph. Never fetch URLs or persist prose.
// Standard WebCrypto is needed only in the review tool, not the browser adapter.
import {normalize,extract} from './rules.mjs'

export async function inspectParagraph(text) {
  const normalized=normalize(text)
  if (!normalized || normalized.length>1200) throw new RangeError('请提供一段公开英文玩法说明，最多 1200 个规范化字符。')
  const bytes=new TextEncoder().encode(normalized)
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  const sha256=Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')
  return {units:normalized.length,sha256,hits:extract(text)}
}

export async function verifyParagraph(text,row) {
  if (!row || typeof row.sha256!=='string' || !Array.isArray(row.hits) || !row.hits.length) return false
  const got=await inspectParagraph(text)
  if (got.sha256!==row.sha256 || got.units!==row.units || got.hits.length!==row.hits.length) return false
  return got.hits.every(({code,spans},i)=>{
    const checked=row.hits[i]
    if (checked?.code!==code || !checked.spans || Object.keys(checked.spans).length!==3) return false
    return ['action','constraint','feedback'].every(name=>{
      const pair=checked.spans[name]
      return Array.isArray(pair) && pair.length===2 && pair[0]===spans[name][0] && pair[1]===spans[name][1]
    })
  })
}


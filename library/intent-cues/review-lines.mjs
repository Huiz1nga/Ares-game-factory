// One public body paragraph per JSON line, pre-cleared outside this script.
// No network, no files, no redirects, no auto-publication or change to catalog.
import {createInterface} from 'node:readline'
import {inspectParagraph,verifyParagraph} from './review.mjs'
import {sources} from './sources.mjs'
import {records} from '../live-catalog.mjs'

const lookup=new Map(records.map(r=>[r.id,r]))
const approvedKinds=['official','platform','press']
const gates=['publicText','rightsChecked','sameEdition','bodyOnly','officialOrigin']
const send=data=>process.stdout.write(JSON.stringify(data)+'\n')
const seen=new Set()
let index=0
const input=createInterface({input:process.stdin,crlfDelay:Infinity,terminal:false})
for await(const line of input) {
  index++
  if(index>300){send({index,status:'batch_limit'});break}
  if(line.length>20000){send({index,status:'length'});continue}
  try {
    const candidate=JSON.parse(line)
    if (process.argv.includes('--verify')) {
      const row=sources.find(x=>x.source.url===candidate.url)
      const match=Boolean(row && await verifyParagraph(candidate.text,row))
      send({index,status:!row?'unknown_url':match?'same_evidence':'changed_or_incomplete'})
      continue
    }
    if (!gates.every(k=>candidate.checked?.[k]===true)) {
      send({index,status:'needs_clearance'})
      continue
    }
    const r=lookup.get(candidate.id)
    if(!r || r.steamId!==candidate.steamId || r.en!==candidate.en || !Number.isInteger(r.steamId)) {
      send({index,status:'identity'})
      continue
    }
    const u=new URL(candidate.url)
    if(u.protocol!=='https:' || u.username || u.password || u.port || u.search || u.hash ||
        !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) || u.pathname.length>300 ||
        /(?:^|\/)(?:login|account|auth|register)(?:\/|$)/i.test(u.pathname) ||
        !approvedKinds.includes(candidate.kind) || !/^\d{4}-\d{2}-\d{2}$/.test(candidate.accessed) ||
        new Date(candidate.accessed).toISOString().slice(0,10)!==candidate.accessed){
      send({index,status:'source_metadata'})
      continue
    }
    const evidence=await inspectParagraph(candidate.text)
    const key=r.id+'|'+evidence.sha256
    if (seen.has(key)) {send({index,status:'duplicate'});continue}
    seen.add(key)
    send({index,id:r.id,source:{url:u.href,kind:candidate.kind,accessed:candidate.accessed},
      status:evidence.hits.length?'editorial_review':'needs_input',auto:false,...evidence})
  } catch {
    send({index,status:'bad_input'})
  }
}


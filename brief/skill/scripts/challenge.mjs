// Independent boundary test. Run on the already captured build. The regular suite stays immutable.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {read,write,digest,safeFile} from './content.mjs'
import {inspect} from './gate.mjs'
import {withBrowser} from './play.mjs'
import {capture} from './probe.mjs'

export async function challenge(work,take,file){
 const p=read(safeFile(work,'plan.json')),test=read(file)
 const {id,desktop,phone}=test
 assert(/^[a-z][a-z0-9-]{1,34}$/.test(id)&&desktop&&phone)
 const d=path.join(work,'game'),base=inspect(safeFile(work,'plan.json'),d,take)
 const out=path.join(take,'extras',id)
 assert(!fs.existsSync(out),'choose an unused boundary test')
 const plan={...p,desktop,phone}
 delete plan.evidence
 for(const cfg of [desktop,phone])assert(cfg.stages?.length>=3&&cfg.stages.length===cfg.inputs.trim().split(/\s+/).filter(x=>x==='!').length)
 fs.mkdirSync(out,{recursive:true})
 const spec=path.join(out,'plan.json')
 write(spec,plan)
 await withBrowser(async()=>{for(const mode of ['desktop','phone'])await capture(spec,d,out,mode)})
 const proof=inspect(spec,d,out)
 assert.equal(base.artifact,digest(d))
 assert.equal(base.artifact,proof.artifact)
 write(path.join(out,'proof.json'),proof)
 return proof
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [work,take,file]=process.argv.slice(2)
 assert(file,'challenge.mjs WORK TAKE CASE.json')
 const x=await challenge(work,take,file)
 console.log(x.slug,x.reviewKey,x.modes.desktop.frames,x.modes.phone.frames)
}

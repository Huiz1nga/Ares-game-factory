// Producer control. Never import or execute JS from an author workspace on this host.
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {hash,digest,fileHash,read,write,safeFile} from './content.mjs'
import {compile} from './craft.mjs'
import {inspect,checkEvidence} from './gate.mjs'
import {variants} from '../kits/compose.mjs'

export function receive(job,take,pinned,out) {
 const root=path.resolve(job)
 assert(/^[a-z0-9-]+$/.test(take),'take name')
 const form=read(safeFile(root,'intake.json'))
 assert(form.schema==='zc-job/1'&&form.requestHash===hash(form.request),'bad intake')
 assert(pinned===form.skill&&/^[a-f0-9]{64}$/.test(pinned),'use the digest saved at dispatch')
 const src=path.join(root,'author'),frozen=path.join(src,'skill')
 const plan=safeFile(root,'author/plan.json'),p=read(plan)
 assert(p.brief===form.request&&p.reference?.checked===true,'missing original brief or comparison')
 assert(!fs.lstatSync(path.join(src,take)).isSymbolicLink(),'linked evidence')
 assert(digest(frozen)===pinned,'skill changed after dispatch')
 const {r,html,sha256,scene,runtime,kitHash}=compile(src,{},frozen)
 assert(p.slug===r.slug&&fileHash(safeFile(src,'game/index.html'))===sha256,'rebuild mismatch')
 assert(fs.readdirSync(path.join(src,'game')).length===1,'one file only')
 for(const mode of ['desktop','phone'])assert(p[mode].stages?.length>=4,'need four stages')
 const logs=inspect(plan,path.join(src,'game'),path.join(src,take))
 if(form.protocol>=3)assert(p.geometry===true,'new jobs require measured control bounds')
 if(form.protocol>=2){
   assert.equal(r.schema,'zc-craft/2','new jobs require the current recipe schema')
   assert(p.sound===true&&p.evidence&&p.reject?.length>=2,'current jobs require sound and a visible witness for each rejection criterion')
   for(const mode of ['desktop','phone'])checkEvidence(p.reject,p.evidence[mode],read(safeFile(src,take+'/'+mode+'/'+p.slug+'.json')))
 }
 const names=['scene.html','recipe.json','plan.json','notes.md']
 for(const n of ['challenges.json','variants.json'])if(fs.existsSync(path.join(src,n)))names.push(n)
 const files=Object.fromEntries(names.map(n=>[n,fileHash(safeFile(src,n))]))
 const receipt={schema:'zc-received/1',slug:r.slug,author:p.author,take,version:form.version,skill:pinned,request:form.requestHash,files,
     scene,runtime,kitHash,sha256,variants:variants(r),logs}
 assert(!fs.existsSync(out),'new review folder required')
 fs.mkdirSync(out,{recursive:true,mode:0o700})
 for(const n of names){
   const to=path.join(out,n)
   fs.copyFileSync(safeFile(src,n),to,fs.constants.COPYFILE_EXCL)
   assert(fileHash(to)===files[n],'changed during copy')
 }
 write(path.join(out,'received.json'),receipt)
 return receipt
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [job,take,skillSHA,out]=process.argv.slice(2)
 assert(out,'receive.mjs PRIVATE_JOB TAKE PINNED_SKILL_SHA NEW_REVIEW_DIR')
 const r=receive(job,take,skillSHA,out)
 console.log(r.slug,r.version,r.logs.reviewKey,r.variants.length,'received for review')
}

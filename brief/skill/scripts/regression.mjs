// Run on a reviewed sample. Mutations live in a fresh temporary copy only.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import {read,write,hash} from './content.mjs'
import {verify} from './gate.mjs'
const [src,game,out,decision]=process.argv.slice(2)
if(!decision)throw Error('regression.mjs PLAN BUILD RUN DECISION')
const check=verify(src,game,out,decision)
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'zc-review-'))
let count=0
try{
 const plan=path.join(tmp,'plan.json'),dist=path.join(tmp,'game'),proof=path.join(tmp,'run'),d=path.join(tmp,'decision.json')
 fs.copyFileSync(src,plan)
 fs.cpSync(game,dist,{recursive:true})
 const file=m=>path.join(proof,m,check.slug+'.json')
 for(const m of ['desktop','phone']){
   const folder=path.dirname(file(m))
   fs.mkdirSync(folder,{recursive:true})
   const copy=n=>fs.copyFileSync(path.join(out,m,n),path.join(folder,n))
   copy(check.slug+'.json')
   const r=read(file(m))
   for(const s of r.shots)copy(s.file)
   if(r.film)copy(check.slug+'.webm')
 }
 fs.copyFileSync(decision,d)
 function test(name,f,edit,reason,json=true){
   const keep=fs.readFileSync(f)
   const value=edit(json?read(f):Buffer.from(keep))
   if(json)write(f,value)
   else fs.writeFileSync(f,value)
   assert.throws(()=>verify(plan,dist,proof,d),reason,name)
   fs.writeFileSync(f,keep)
   console.log('blocked',name);count++
 }
 const m='desktop',log=file(m),shot=path.join(path.dirname(log),read(log).shots[0].file)
 const flip=b=>{b[Math.floor(b.length/2)]^=1;return b}
 test('same author',d,v=>({...v,reviewer:' '+read(plan).author.toUpperCase()+' '}),/Separate/)
 test('unresolved',d,v=>({...v,blockers:['Unresolved']}),/Blocked/)
 test('overstated device scope',d,v=>({...v,deviceScope:'physical-device'}),/emulated touch/)
 if(read(plan).reject?.length){
   test('unchecked exclusion',d,v=>({...v,checks:[]}),/every rejection/)
   test('open exclusion',d,v=>{v.checks[0].clear=false;return v},/Unresolved criterion/)
 }
 test('no approval',d,v=>({...v,decision:'revise'}),/Blocked/)
 test('replayed decision',d,v=>({...v,reviewKey:'wrong'}),/Stale/)
 test('wrong witness',d,v=>({...v,desktop:{...v.desktop,witness:'no-such-result'}}),/witness/)
 test('same size build',path.join(dist,'index.html'),flip,/changed/,false)
 test('changed plan',plan,v=>({...v,brief:v.brief+'!'}),/changed/)
 test('replaced image',shot,flip,/Frame changed/,false)
 test('wrong device',log,v=>({...v,mode:'phone'}),/Wrong run/)
 test('no input',log,v=>({...v,events:[]}),/Missing inputs/)
 test('error',log,v=>({...v,errors:['webgl']}),/Browser errors/)
 test('pre-existing success',log,v=>({...v,before:read(d).desktop.witness}),/already present/)
 test('bad time',log,v=>{v.shots[0].stamp=v.end+1;return v},/chronology/)
 if(read(plan).desktop.stages)test('missed stage',log,v=>{v.shots[1].text='';return v},/Wrong stage/)
 const saved=read(log).shots.map(s=>[path.join(path.dirname(log),s.file),fs.readFileSync(path.join(path.dirname(log),s.file))])
 try{
   for(const [f] of saved)fs.writeFileSync(f,saved[0][1])
   test('duplicate captures',log,v=>{for(const s of v.shots)s.sha256=hash(saved[0][1]);return v},/Duplicate evidence/)
 }finally{for(const [f,b] of saved)fs.writeFileSync(f,b)}
 assert.deepEqual(verify(plan,dist,proof,d),check)
 console.log('Original verified twice. Rejected',count,'mutations.')
}finally{fs.rmSync(tmp,{recursive:true,force:true})}

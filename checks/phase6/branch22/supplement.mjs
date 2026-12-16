// Receipts for the second desktop browser and the final unit runs.
import assert from 'node:assert/strict'
import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const root=resolve('docs/pm/evidence/round22'),stage=resolve('.local/p22')
const read=f=>readFileSync(f,'utf8'),parse=f=>JSON.parse(read(f))
const evidence=k=>parse(root+'/'+k+'.json')
function pin(name,value){
 const text=JSON.stringify(value,null,2)+'\n',file=root+'/'+name+'.json'
 assert(!/C:[\\/]+Users[\\/]/i.test(text))
 if(!existsSync(file)&&process.argv.includes('--archive'))writeFileSync(file,text,{flag:'wx'})
 assert.equal(read(file),text)
 return createHash('sha256').update(text).digest('hex')
}
const archive=process.argv.includes('--archive')
const readRun=(name,path)=>archive?parse(stage+'/alpine-chrome/'+path+'.json'):evidence(name)
const edition=evidence('mountain'),digests={}
if(archive)assert.deepEqual(edition,readRun('', 'edition'))
const browsers=new Set()
for(const [name,dir,count]of [['previews','preview',0],['handoff','test-all',46],['controls','contrast',6]]){
 const key='chrome-'+name,edge=evidence('mountain-'+name),chrome=readRun(key,dir+'/report')
 for(const t of [edge,chrome]){
   assert.equal(t.errors.length+t.outbound.length+t.offlineRequests,0)
   assert(!t.human&&t.synthetic&&!t.realMobileDevices)
   assert.equal(t.files.length,count)
   if(name!=='controls')assert.equal(t.sha,edition.sha)
   browsers.add(t.browser)
 }
 assert.deepEqual(edge.files,chrome.files)
 if(name==='previews'){
   for(const t of [edge,chrome]){
     assert.deepEqual(t.checks.map(x=>x.w),[1440,390,320,966])
     for(const {clips}of t.checks){
       assert.deepEqual(Object.keys(clips).sort(),Object.keys(edition.videos).sort())
       for(const [w,h,seconds,inline,loop,played]of Object.values(clips)){
         assert(w===800&&h===450&&seconds>=4&&inline&&loop&&played>0)
       }
     }
   }
 }else{
   assert.deepEqual(edge.checks,chrome.checks)
   if(name==='controls'){
     assert.deepEqual(edge.base,chrome.base);assert.deepEqual(edge.edited,chrome.edited)
     assert.deepEqual(chrome.checks.map(t=>[t.state,t.score]),[['won',8],['lost',3],['won',5],['won',5]])
   }
 }
 digests[key]=pin(key,chrome)
}
assert.equal(browsers.size,2)
const units={}
for(const [group,total]of [['weave',47],['highlights',22],['forge',388]]){
 const summary=archive?Object.fromEntries([...read(stage+'/final-'+group+'.log').matchAll(/^ℹ (tests|pass|fail|cancelled|skipped|todo) (\d+)/gm)].map(m=>[m[1],Number(m[2])])):evidence('supplement').units[group]
 assert.deepEqual(summary,{tests:total,pass:total,fail:0,cancelled:0,skipped:0,todo:0})
 units[group]=summary
}
const txt=archive?read(stage+'/final-components.log'):null
const cuts=archive?{reviewed:+txt.match(/reviewed: (\d+)/)[1],exportable:+txt.match(/exportable: (\d+)/)[1],skip:txt.match(/skip: \[ \[ '([^']+)', '([^']+)' \] \]/).slice(1)}:evidence('supplement').cuts
assert.deepEqual(cuts,{reviewed:51,exportable:50,skip:['clip-87','no move before cue']})
const passed=Object.values(units).reduce((n,r)=>n+r.pass,0)
pin('supplement',{internal:true,humanEvidence:false,realDevices:0,edition:edition.sha,versions:[...browsers],digests,perBrowser:{filmChecks:16,handoff:46,contrast:6},units,passed,cuts})
console.log('Two desktop browsers agreed on 52 downloads each and four finishes. Tests passed:',passed)

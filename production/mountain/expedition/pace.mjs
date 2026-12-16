// Distinguish accessible entry presets from an actual skill challenge. No gameplay code changes.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.local/p22/alpine-b'
const body=readFileSync('output/交付/技术对齐-1216/山地赛事二创/versions/alpine-line/v1/full.json.gz')
assert.equal(createHash('sha256').update(body).digest('hex'),'06621d88a0c861aa8d8084f358328a001eb3274c982703231d9853ab5d372515')
const src=JSON.parse(gunzipSync(body)).workspace.files
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const {enter,step,desired}=await import(url(src['game/src/rules.js'].replace("'./course.js'","'"+url(src['game/src/course.js'])+"'")))
const verified=JSON.parse(readFileSync(join(dir,'test-all/report.json')))
function run(c,interval){
 const s=enter(c)
 let ctrl=0,changes=0
 while(!s.done&&s.tick<12000){
   if(interval&&s.tick%interval===0){
     const err=desired(s)-s.x-.135*s.v
     const next=Math.abs(err)>1.35?Math.sign(err):0
     if(ctrl!==next)changes++
     ctrl=next
   }
   step(s,ctrl,false)
 }
 assert(s.done)
 return {count:s.passed,of:s.c.gates.length,need:s.c.goal,win:s.win,fall:s.falls,changes,time:+s.t.toFixed(2),penalty:+s.penalty.toFixed(2)}
}
const rows=[]
for(const x of verified.checks){
 const list=x.cfg?[['standard',x.cfg],['wide',x.remix]]:[['tour',x.selected],['expert',{...x.selected,speed:28,gateWidth:7}]]
 for(const [level,c] of list){
   const passive=run(c,0),curves=[6,12,18,24,30,36,42,48,54,60].map(n=>({stepMs:Math.round(n/60*1000),...run(c,n)}))
   const best=Math.max(...curves.map(x=>x.count))
   const first=curves[1]
   rows.push({sport:x.sport,level,c,passive,curves,best})
   console.log(x.sport,level,passive.count+'/'+passive.of,passive.win,'→',first.count,first.win,'max',best)
 }
}
assert.equal(rows.length,10)
writeFileSync(join(dir,'pace.json'),JSON.stringify({simulation:true,humanEvidence:false,rows,limits:'No observations of people. Baseline has no input. Script updates direction on a timer, no action key. Intervals are conditions, not people or reaction times.'},null,2)+'\n')

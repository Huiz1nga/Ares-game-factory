// The film is an edit of the same team run. Its wall-clock cuts differ from
// gameplay seconds. Interpolate within each recorded shot, then replay the
// rider commands to the selected game tick. The last three gates are explicit.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,sep,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const dir=resolve('.local/p22',process.argv[2])
assert(dir.startsWith(resolve('.local/p22')+sep+'bridge-'))
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const ev=name=>read('docs/pm/evidence/round22/tour/'+name+'.json')
const mod=name=>import(pathToFileURL(join(dir,'restore/game/'+name+'.js')).href)
const {teamRun,cut,contest,comeback}=await mod('pass')
const {direct}=await mod('src/reel')
const {configure}=await mod('src/course')
const {runReplay}=await mod('src/rules')
const r=teamRun(configure({course:'tour'})),film=direct(r)
const clock=ev('record').checks[0].measure
const shots=film.segments.map(({label,first,end},i)=>{
 const [title,ms]=clock.cuts[i]
 assert(title.endsWith(label),title)
 return {label,first:first+1,last:end+1,ms:i===0?0:ms}
})
assert.equal(shots.length,9)
assert(Math.abs(clock.elapsed-23300)<100)
const map=[],near=new Set()
for(let frame=0;frame<699;frame++){
  const t=frame*1000/30,index=shots.findLastIndex(z=>t>=z.ms)
  const s=shots[index],next=shots[index+1]?.ms||23300
  const candidate=Math.min(s.last,s.first+Math.floor((s.last-s.first+1)*(t-s.ms)/(next-s.ms)))
  const selection=cut(r,candidate,'team')
  const {source,entry}=selection
  assert.equal(selection.opponent.score,3)
  assert.equal(comeback(selection).tick,entry.at)
  assert.deepEqual(contest({...entry,log:r.log}),selection)
  assert.equal(source.index+3,selection.end)
  near.add(source.index+1)
  map.push([entry.at,source.index+1,candidate!==entry.at?1:0])
}
assert(map.at(-1)[2]===1)
writeFileSync(join(dir,'anchors.json'),JSON.stringify({shots,map,cfg:r.cfg,log:r.log})+'\n')
const checks={filmFrames:map.length,shots:shots.length,starts:[...near],fallback:map.filter(z=>z[2]).length,custom:0,replays:0,activities:[],minHits:36,maxTicks:0}
console.log('Anchor coverage',checks)
for(const sport of ['ski','board','bike']){
  let min=Infinity,max=0,minScore=36,total=0
  for(const scene of ['sunset','blue'])for(let speed=12;speed<=36;speed++)for(let gateWidth=6;gateWidth<=16;gateWidth++){
    const input=configure({course:'tour',sport,scene,speed,gateWidth,target:4+(gateWidth-6)*2})
    const run=teamRun(input)
    assert.deepEqual(run.cfg,input)
    assert(run.win&&run.tick<12000)
    const replay=runReplay(input,run.log)
    assert.equal(replay.tick,run.tick)
    assert.equal(replay.style,run.style)
    assert.equal(replay.passed,run.passed)
    assert.equal(replay.marks,run.marks)
    assert.equal(replay.rings,run.rings)
    assert(run.passed>=21)
    checks.custom++;total++
    minScore=Math.min(minScore,run.passed);min=Math.min(min,run.t);max=Math.max(max,run.t)
    checks.minHits=Math.min(checks.minHits,run.passed)
    checks.maxTicks=Math.max(checks.maxTicks,run.tick)
    if(speed===12||speed===36||gateWidth===9){
      for(const tick of [30,Math.round(.51*run.tick),run.tick]){
        const sample=cut(run,tick,'team')
        assert.deepEqual(comeback(sample).cfg,input)
        checks.replays++
      }
    }
  }
  checks.activities.push({sport,total,minScore,fastSec:+min.toFixed(2),slowSec:+max.toFixed(2)})
  console.log(sport,total,minScore,min,max)
}
assert.equal(checks.custom,1650)
writeFileSync(join(dir,'coverage.json'),JSON.stringify(checks,null,2)+'\n')

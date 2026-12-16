// 复算官方分岔与本次改口操作，按状态核对字幕。没有自定义引擎或改写存档。
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {lookup,href,signature,toPath} from '../model.mjs'
import {stories,readPairs} from '../story-bank.mjs'
import {chapters as one} from '../directors/timeline.mjs'
import {chapters as two} from '../directors2/timeline.mjs'
import {chapters as three} from '../behind/timeline.mjs'
import {samples} from '../tasting/launch.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {chapters} from './timeline.mjs'
import {dir} from './browser.mjs'
export const sha=b=>createHash('sha256').update(b).digest('hex')
export const hash=x=>sha(JSON.stringify(x))
export const read=path=>JSON.parse(readFileSync(path))
export const raw=(id,route,f)=>join(dir,'raw',id+'-'+route+'-'+f+'.png')
export const expand=runs=>runs.flatMap(([mask,n])=>Array(n).fill(mask))
const seen=new Set([...one,...two].map(c=>lookup.get(c.id).config.engine))
for(const c of three)seen.add(readRecipe(samples.get(c.links[0].split('=')[1])).config.engine)
const extract=({score,moves,selection,lastPick,event,coins,level,shipped,goods,station,phase,selected,revisions,clues,stock,verdict,history})=>
  ({score,moves,selection,lastPick,event,coins,level,shipped,goods,station,phase,selected,revisions,clues,oil:stock?.oil,verdict,order:history?.at(-1)?.label})
const pairs=await readPairs(path=>read(new URL('../'+path,import.meta.url)))
export async function inspect(c){
  const {id}=c,story=stories.find(v=>v.id===id),p=pairs.find(v=>v.id===id),item=lookup.get(id)
  const {openSource,decode}=await import('../'+story.base+'/source.mjs')
  const {t,at}=await openSource(id)
  assert.ok(!seen.has(item.config.engine))
  assert.deepEqual([p.frame,p.tick,p.startHash],[c.frame,c.tick,hash(at(c.frame).scene.snapshot())])
  assert.equal(href(id)+'&fork=1',c.href)
  assert.equal(p.source.signature,signature(item.recipe))
  assert.deepEqual(p.source.config,item.config)
  assert.equal(hash(t),p.source.timelineHash)
  assert.equal(sha(readFileSync(new URL('../'+story.base+'/'+p.source.original,import.meta.url))),p.source.videoSha256)
  assert.equal(sha(readFileSync(new URL('../../../'+p.source.modulePath,import.meta.url))),p.source.moduleSha256)
  const runs={a:p.branches.a.runs,b:p.branches.b.runs}
  if(item.config.engine==='story'){
    runs.revise=[...runs.a,[1,1],[0,47],[16,1],[0,53],[16,1],[0,97],[16,1],[0,33]]
    runs.accept=[...runs.a,[16,1],[0,15]]
  }
  const takes={}
  for(const [key,keys] of Object.entries(runs)){
    const {scene}=at(p.frame),trace=[scene.snapshot()],events=[]
    const masks=expand(keys)
    for(const [step,m] of masks.entries()){
      scene.step(1/60,decode(m))
      const s=scene.snapshot()
      assert.equal(s.status,'playing')
      if(s.score!==trace.at(-1).score)events.push([step+1,s.score])
      trace.push(s)
    }
    const traceHash=hash(trace.map(hash))
    if(p.branches[key]){
      assert.equal(traceHash,p.branches[key].traceHash)
      assert.equal(sha(readFileSync(new URL('../'+story[key].video,import.meta.url))),p.media[id+'-'+key+'.mp4'].sha256)
    }
    const span=c.spans.find(s=>s.route===key)
    if(span)assert.equal(masks.length,2*(span.count-1))
    const states=trace.map(extract)
    takes[key]={runs:keys,traceHash,events,states,last:states.at(-1)}
  }
  const {a,b,revise,accept}=takes
  let evidence
  if(item.config.engine==='merge'){
    const picks=[a,b].map(q=>q.last.lastPick.length)
    assert.deepEqual(picks,[4,7])
    assert.deepEqual([a.events,b.events],[[[157,2]],[[157,3]]])
    assert.deepEqual(a.states[0].score,1)
    for(const v of [a,b])assert.equal(v.last.moves-v.states[0].moves,1)
    for(const v of [a,b])assert.deepEqual(v.states[156].selection,v.last.lastPick)
    evidence={picks,points:[1,2],selectionAt:156,harvestAt:157}
  }else if(item.config.engine==='workshop'){
    assert.deepEqual([a.last.coins,b.last.coins,a.last.level,b.last.level],[18,20,1,0])
    assert.deepEqual([a.events.at(-1),b.events.at(-1)],[[145,4],[181,4]])
    for(const t of [a,b])assert.equal(t.last.shipped-t.states[0].shipped,2)
    evidence={additionalSales:2,remainingCoins:[18,20],finishedAt:[145,181],secondsSaved:(181-145)/60}
  }else{
    assert.deepEqual(revise.states.slice(0,a.states.length),a.states)
    const s=revise.states
    assert.deepEqual([s[96].verdict,s[96].oil,s[96].revisions],[false,0,1])
    assert.deepEqual([s[251].phase,s[251].selected,s[251].revisions,s[251].oil],['choice',1,0,1])
    assert.deepEqual([s[305].verdict,s[305].clues,s[305].oil],[true,2,1])
    assert.deepEqual([accept.last.score,accept.last.clues,accept.last.oil,accept.last.order],[2,1,0,'敲西窗'])
    assert.deepEqual([revise.last.score,revise.last.clues,revise.last.oil,revise.last.order],[2,2,1,'敲东窗'])
    evidence={wrongPreview:96,undoSelection:199,undoResolved:251,correctPreview:305,confirm:403,
      counterexample:'两条路最终得分相同，确认西窗只剩一条线索和零份油。',accepted:accept.last,revised:revise.last}
  }
  return {id,title:item.title,engine:item.config.engine,href:c.href,remix:toPath(item.recipe,id),source:p.source,
    frame:p.frame,tick:p.tick,startHash:p.startHash,score:p.score,prompt:story.prompt,choices:[story.a.title,story.b.title],takes,evidence}
}
export async function all(){
  const rows=[]
  for(const c of chapters)rows.push(await inspect(c))
  assert.equal(new Set(rows.map(row=>row.engine)).size,3)
  return rows
}

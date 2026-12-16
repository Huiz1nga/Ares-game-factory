import {createScene} from '../../../production/forge/survive/index.mjs'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const read=file=>readFile(new URL(file,import.meta.url),'utf8')
const recipe=JSON.parse(await read('../survive-choice17/edited.recipe.json'))
const {config}=readRecipe(recipe)
const sha=createHash('sha256').update(await read('../../../production/forge/survive/index.mjs')).digest('hex')

// Reader for a downloaded trace. No timing compiler or result data is used
// to advance the independently instantiated production scene.
export function independent(runs){
  const game=createScene(config)
  let frame=0,start
  const events=[]
  for(const [mask,n] of runs){
    assert.ok([1,2,4,17,20].includes(mask)&&Number.isInteger(n)&&n>0&&frame+n<=180)
    for(let i=0;i<n;i++){
      const before=game.snapshot()
      assert.equal(before.status,'playing')
      game.step(1/60,{up:!!(mask&4),right:!!(mask&2),left:!!(mask&1),action:mask>16})
      const s=game.snapshot()
      if(++frame===90)start=s
      if(frame<=90)continue
      for(const [k,name] of [['dashes','dash'],['hits','hit'],['blocks','block'],['dodges','dodge'],['score','pickup']])
        if(s[k]!==before[k])events.push({tick:frame-90,name,value:s[k]})
      if(s.status!=='playing')events.push({tick:frame-90,name:s.status})
    }
  }
  const s=game.snapshot()
  assert.ok(frame===180||s.status==='lost')
  return {s,start,events,frame}
}
export function verifyReceipt(trace){
  assert.equal(trace.engineSha256,sha)
  assert.equal(trace.format,'zaochang/turn/1')
  assert.deepEqual(trace.config,config);assert.deepEqual(trace.recipe,recipe)
  assert.deepEqual([trace.hz,trace.cut,trace.length],[60,90,90])
  assert.deepEqual(trace.keys,{left:1,right:2,up:4,action:16})
  const results={}
  let previous=null
  for(const id of ['a','b']){
    const row=trace[id]
    if(id==='b'&&!row)continue
    const {s,start,events,frame}=independent(row.runs)
    if(previous)assert.deepEqual(start,previous)
    previous=start
    assert.deepEqual(row.runs[0],[2,90])
    const {flash,up}=row.input
    assert.ok(Number.isInteger(up)&&up>=0&&up<=90)
    assert.ok(flash===null||Number.isInteger(flash)&&flash>=0&&flash<90)
    const masks=row.runs.slice(1).flatMap(([mask,n])=>Array(n).fill(mask))
    assert.equal(row.tick,frame-90)
    for(let i=0;i<masks.length;i++){
      assert.equal(masks[i]&7,i<up?4:1)
      assert.equal(!!(masks[i]&16),flash!==null&&i>=flash&&i<flash+3)
    }
    assert.equal(masks.at(-1),row.mask)
    assert.deepEqual(events,row.events)
    for(const field of ['hp','score','wind','gold','shield','hits','dodges','dashes','status'])
      assert.equal(row[field],s[field])
    for(const field of ['x','y'])assert.ok(Math.abs(row[field]-s[field])<1e-7)
    results[id]={input:row.input,hp:s.hp,score:s.score,status:s.status,events}
  }
  return results
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert.match(process.argv[2]??'',/\.json$/i,'请指定按键记录 JSON')
  const bytes=await readFile(process.argv[2])
  assert.ok(bytes.length<=65536,'记录过大')
  const result=verifyReceipt(JSON.parse(bytes.toString('utf8')))
  console.log('输入与逐步重算结果一致')
  console.log(JSON.stringify(result,null,2))
}

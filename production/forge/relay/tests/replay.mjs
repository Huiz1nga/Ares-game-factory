import {createScene} from '../index.mjs'
import {makeDriver,createGestures,nextMove} from '../adapter.mjs'
import assert from 'node:assert/strict'
export {makeDriver}
export const patterns=['sweep','switch','pulse']
export const sample=pattern=>({engine:'relay',pattern,world:({sweep:'ink',switch:'alpine',pulse:'dusk'})[pattern],
  feel:'flow',difficulty:'normal',seed:41,target:5})
const keys=['left','right','up','down','action']
export const pack=input=>keys.reduce((m,k,i)=>input?.[k]?m|1<<i:m,0)
export const unpack=m=>Object.fromEntries(keys.map((k,i)=>[k,!!(m&1<<i)]))
export function replay(config,runs){
  const scene=createScene(config)
  for(const [m,n] of runs){
    assert.ok(Number.isInteger(m)&&m>=0&&m<32&&Number.isInteger(n)&&n>0)
    const input=unpack(m)
    for(let i=0;i<n;i++)scene.step(1/60,input)
  }
  return scene.snapshot()
}
// 直点和五键分别运行。坐标只选一处落脚点或一次落桨，持续移动由候选适配器分步完成。
export function run(c,{touch=false,mistake=false,record=false}={}){
  const scene=createScene(c),driver=makeDriver(c,{mistake})
  const g=touch&&createGestures(c)
  const runs=[],taps=[],events=[]
  const initial=scene.snapshot()
  let s=initial
  for(let tick=0;tick<3600&&s.status==='playing';tick++){
    let input
    if(g){
      if(!g.pending()){
        const cmd=nextMove(s,{mistake})
        if(cmd){
          const point=cmd.id!=null?s.platforms[cmd.id][cmd.col]:
            s.canPass?{x:s.platforms[0][s.actors[0].col].x,y:264}:{x:481,y:292}
          assert.ok(g.tap(point.x,point.y,s),'触点被拒 '+JSON.stringify({c,tick,point}))
          taps.push([tick,point.x,point.y])
        }
      }
      input=g.step(s)||{}
    }else input=driver(s,tick)
    const m=pack(input)
    if(runs.at(-1)?.[0]===m)runs.at(-1)[1]++
    else runs.push([m,1])
    scene.step(1/60,input)
    const prev=s
    s=scene.snapshot()
    if(record&&s.serial!==prev.serial&&(s.score<1||s.event==='lit'||s.status!=='playing')){
      const {tick,event,active,energy,cost,opens,passes,streak,lastStroke,score,status}=s
      events.push({tick,event,active,cols:s.actors.map(a=>a.col),energy,cost,opens,passes,streak,lastStroke,score,status})
    }
  }
  assert.equal(s.status,mistake?'lost':'won',JSON.stringify({c,mistake,touch,tick:s.tick,score:s.score}))
  assert.equal(s.score,mistake?0:c.target)
  if(mistake)assert.equal(s.reason,({sweep:'steps',switch:'fare',pulse:'tired'})[c.pattern])
  else for(const h of s.history){
    if(c.pattern==='sweep'){
      assert.deepEqual(h.positions,[0,0].map(()=>h.positions[0]))
      assert.equal(h.steps,10);assert.equal(h.cost,10)
    }else if(c.pattern==='switch'){
      assert.equal(h.left,({easy:6,normal:4,hard:2})[c.difficulty])
      assert.ok([1,2,3].includes(h.cross))
    }else{assert.equal(h.strokes,2*h.score);assert.equal(h.misses,0);assert.equal(h.left,s.capacity)}
  }
  assert.deepEqual(replay(c,runs),s)
  scene.step(1/60,{action:true})
  assert.deepEqual(scene.snapshot(),s)
  scene.reset()
  assert.deepEqual(scene.snapshot(),initial)
  return {config:c,runs,taps,events,end:s}
}

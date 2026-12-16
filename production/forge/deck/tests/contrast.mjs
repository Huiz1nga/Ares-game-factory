import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createScene} from '../index.mjs'
import {replay,demo,dt} from './matrix.mjs'

export function control(config,frames,at){
  const g=createScene(config),max=g.snapshot().seconds*60
  for(let n=1;n<=frames;n++)g.step(dt,at(n))
  const end=g.snapshot()
  for(let n=frames;n<max;n++)g.step(dt,{})
  const final=g.snapshot()
  return {score:end.score,atCutoff:end.status,status:final.status,plays:end.plays,denied:end.denied}
}
// 外部改变策略，只选可用牌。每次先保留最多能量，同能量时多拿灯光，升级优先绿色。
function conserve(config,limit){
  const g=createScene(config),frames=[]
  const step=keys=>g.step(dt,keys)
  while(g.snapshot().status==='playing'&&g.snapshot().plays<limit){
    const s=g.snapshot()
    const field=s.phase==='draft'?s.offers:s.hand
    let i=0,best=-Infinity
    field.forEach((c,j)=>{
      if(c.playable===false)return
      const p=c.preview
      const utility=p?((p.gain+p.refund-p.cost)*10+p.light-(p.recycle?50:0)):5-c.suit
      if(utility>best){best=utility;i=j}
    })
    if(i!==s.selected){
      step((i-s.selected+3)%3===1?{right:true}:{left:true})
      for(let k=0;k<s.travel;k++)step({})
    }
    step({action:true});step({})
    const f=g.snapshot()
    frames.push([f.last.name,f.score])
    assert.equal(f.denied,0)
  }
  const end=g.snapshot()
  return {plays:end.plays,score:end.score,energy:end.energy,status:end.status,choices:frames}
}

export function contrast(){
  const before=JSON.parse(readFileSync(new URL('../evidence/before.json',import.meta.url),'utf8'))
  const equalTiming=before.results.map(({config,actions,frames,stripped,tap})=>{
    const original=control(config,frames,t=>({action:actions.includes(t)}))
    const taps=control(config,frames,t=>({action:t%20===1}))
    assert.equal(original.score,0)
    assert.equal(taps.score,0)
    return {config,frames,priorWithoutDirections:stripped.score,priorTaps:tap.score,original,taps}
  })
  const rows=[],examples=[]
  let weaker=0
  for(const pattern of ['pulse','switch','sweep'])for(const target of [3,5,7])
    for(const feel of ['snap','flow','weight'])for(const difficulty of ['normal','hard'])
      for(const seed of [1,42,73,9999]){
        const cfg={...demo,world:'alpine',seed,pattern,feel,difficulty,target}
        const {keys,tick,state,trace}=replay(cfg)
        const end=state.seconds*60
        const idle=control(cfg,end,()=>({}))
        const taps=control(cfg,end,t=>({action:t%20===1}))
        const noDir=control(cfg,tick,t=>({action:keys[t-1].action}))
        const noAction=control(cfg,tick,t=>({...keys[t-1],action:false}))
        // Select the actual leftmost card once, then never move again.
        const first=createScene(cfg).snapshot().selected
        const leftmost=control(cfg,end,t=>t===1?{left:first===1,right:first===2}:{action:t%20===0})
        for(const v of [idle,taps,noDir,noAction,leftmost]){
          assert.equal(v.status,'lost')
          assert.equal(v.score,0)
          assert.ok(v.plays<=1)
        }
        assert.equal(state.denied,0)
        const alt=conserve(cfg,state.plays)
        if(alt.score<target)weaker++
        rows.push([pattern,target,feel,difficulty,seed,tick,state.score,noDir.score,taps.score,idle.score,noAction.score,leftmost.score,state.plays,alt.score])
        if(feel==='flow'&&target===5&&difficulty==='normal'&&seed===42)
          examples.push({cfg,tick,status:state.status,score:state.score,active:trace.map(a=>[a[2],a[5]]),noDir,taps,idle,noAction,leftmost,alt})
      }
  return {source:createHash('sha256').update(readFileSync(new URL('../index.mjs',import.meta.url))).digest('hex'),
    priorSource:before.source,synthetic:true,human:false,count:rows.length,weaker,examples,equalTiming,
    fields:['pattern','target','feel','difficulty','seed','frames','winScore','noDirections','repeatAction','idle','noAction','leftmost','plays','conserveScore'],rows}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const r=contrast()
  if(process.argv.includes('--record'))writeFileSync(new URL('../evidence/contrast.json',import.meta.url),JSON.stringify(r)+'\n')
  console.log('count',r.count,'lower score with conservation strategy',r.weaker)
  for(const e of r.examples)console.log(e.cfg.pattern,e.tick,e.score,e.noDir.score,e.taps.score,e.leftmost.score,e.alt.plays,e.alt.score)
}

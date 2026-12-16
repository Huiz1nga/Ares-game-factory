// Generic sweeps of a rectangular grid. No game snapshot is read to pick
// the next key. We record any counterexample rather than suppressing it.
import {createScene} from '../index.mjs'
const loops=[]
for(const across of [true,false])for(const reverse of [true,false]){
  const span=across?7:5,depth=across?5:7
  const [lo,hi,up,down]=across?['left','right','up','down']:['up','down','left','right']
  const walk=[]
  for(let i=0;i<span;i++)walk.push(reverse?hi:lo)
  for(let i=0;i<depth;i++)walk.push(up)
  for(let r=0;r<depth;r++){
    for(let j=0;j<span;j++){
      walk.push('action')
      if(j<span-1)walk.push((r%2===0)!==reverse?hi:lo)
    }
    if(r<depth-1)walk.push(down)
  }
  loops.push(walk)
}
const spiral=['right','action','down','action','left','action','up','action']
loops.push(spiral,['right','right','action','down','left','action','up','action'])
const cases=process.argv.includes('--long')?100:12
for(const pattern of ['sweep','switch','pulse']){
  const bins=Array(4).fill(0)
  let example=null
  for(let q=1;q<=cases;q++)for(const difficulty of ['easy','normal','hard']){
    const cfg={engine:'construct',world:'dusk',pattern,seed:1+q*197%9999,feel:'snap',target:3,difficulty}
    const scene=createScene(cfg)
    for(const loop of loops){
      scene.reset()
      for(let n=0;n<6;n++)for(const key of loop){scene.step(1/60,{[key]:true});scene.step(1/60,{})}
      const s=scene.snapshot()
      bins[s.score]++
      if(s.status==='won')example??={cfg,loop:loops.indexOf(loop)}
    }
  }
  console.log(pattern,'score [0,1,2,3]',bins,'first blind win',example)
  if(example)process.exitCode=1
}

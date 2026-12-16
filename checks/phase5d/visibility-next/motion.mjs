// Fixed inputs only. Compare a reused scene to a fresh repeat of the same
// tape after item replacement, after a loss, then after reset.
import {launch,output} from './lab.mjs'
import {focus,modes,patterns} from './settings.mjs'
import assert from 'node:assert/strict'
const save=await output('motion-'+Date.now())
function exercise(params,style){
  const cfg={...params,...style}
  const a=decorate(games.survive)(cfg),b=trial(games.survive)(cfg)
  const ctx=make(960,540,true)
  const level=make(352,198,true)
  const page=make(704,198*3,true)
  const pixels=scene=>{
    scene.draw(ctx)
    return ctx.getImageData(0,0,960,540).data
  }
  const raw=JSON.stringify(b.snapshot())
  function run(scene,start,end){
    for(let i=start;i<end;i++)scene.step(1/60,{right:i<98})
  }
  const frames=[]
  let previous=0
  for(const [row,stop] of [1,98,1440,0].entries()){
    if(!stop){a.reset();b.reset();previous=0}
    for(const s of [a,b])run(s,previous,stop)
    previous=stop
    const state=b.snapshot()
    const old=pixels(a)
    level.drawImage(ctx.canvas,0,0,352,198)
    if(row<3)page.drawImage(level.canvas,0,198*row)
    const next=pixels(b)
    level.drawImage(ctx.canvas,0,0,352,198)
    if(row<3)page.drawImage(level.canvas,352,198*row)
    const fresh=trial(games.survive)(cfg)
    run(fresh,0,stop)
    const replay=pixels(fresh)
    let changed=0,away=0,repeat=0
    for(let k=0;k<old.length;k+=4){
      if(next[k]!==replay[k]||next[k+1]!==replay[k+1]||next[k+2]!==replay[k+2])repeat++
      if(old[k]===next[k]&&old[k+1]===next[k+1]&&old[k+2]===next[k+2])continue
      changed++
      const x=(k/4)%960+.5,y=Math.floor(k/3840)+.5
      if(!state.cores.some(o=>Math.abs(o.x-x)<31&&Math.abs(o.y+29-y)<16))away++
    }
    const snap=JSON.stringify(state)
    if(JSON.stringify(a.snapshot())!==snap||JSON.stringify(fresh.snapshot())!==snap||
       JSON.stringify(b.snapshot())!==snap||(!stop&&raw!==snap))throw Error('state drift')
    frames.push({stop,score:state.score,status:state.status,cores:state.cores,changed,away,repeat,line:compactStatus(cfg,state)})
  }
  return {frames,image:png(page)}
}
await launch(async({version,invoke,errors,outside,sources})=>{
  const records=[],photos=[]
  for(const pattern of patterns)for(const id of ['night','mono']){
    const cfg={...focus.survive.cfg,pattern}
    const {frames,image}=await invoke(exercise,cfg,modes[id])
    const name='motion-'+pattern+'-'+id+'.png'
    if(id==='night')photos.push({name,sha256:await save(name,image)})
    console.log(pattern,id,frames.map(r=>[r.score,r.status,r.changed,r.away,r.repeat,r.line]))
    assert.ok(frames[1].score>0&&frames[2].status==='lost')
    assert.ok(frames.every(r=>!r.repeat&&!r.away))
    records.push({cfg,id,frames})
  }
  await save('motion.json',{version,sources,records,photos,errors,outside})
})

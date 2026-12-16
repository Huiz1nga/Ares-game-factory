// Real public factory adapter smoke test and incremental warm render timings.
import {launch,output} from './lab.mjs'
import {rows,modes} from './spec.mjs'
import assert from 'node:assert/strict'
const save=await output('bridge-'+Date.now())
function compare(cfg,modes,sample){
  const direct=decorate(games[cfg.engine]),layered=withProtection(decorate,games[cfg.engine])
  const demo=makeDemo(cfg),tick=Math.floor(demo.frames*.58),out=make()
  const drawAt=(scene,c)=>{scene.draw(c);c.getImageData(0,0,1,1)}
  const get=c=>new Uint32Array(c.getImageData(0,0,960,540).data.buffer)
  const probe=make(960,540,true),timings=[]
  const one=cfg=>{
    const a=direct(cfg),b=layered(cfg)
    for(let t=0;t<tick;t++){
      const k=demo.keys(t)
      a.step(1/60,k);b.step(1/60,k)
    }
    const state=JSON.stringify(a.snapshot())
    if(state!==JSON.stringify(b.snapshot()))throw Error('before draw '+cfg.engine)
    function repeat(scene){
      probe.clearRect(0,0,960,540)
      scene.draw(probe)
      const first=get(probe)
      probe.clearRect(0,0,960,540)
      scene.draw(probe)
      const next=get(probe)
      let count=0,peak=0,sum=0
      for(let i=0;i<first.length;i++)if(first[i]!==next[i]){
        count++
        for(let j=0;j<24;j+=8){
          const d=Math.abs((first[i]>>>j&255)-(next[i]>>>j&255))
          sum+=d;peak=Math.max(peak,d)
        }
      }
      return {count,peak,mean:sum/(3*first.length)}
    }
    const drift={stock:repeat(a),guard:repeat(b)}
    if(state!==JSON.stringify(a.snapshot())||state!==JSON.stringify(b.snapshot()))throw Error('after draw '+cfg.engine)
    if(sample){
      const time=s=>{
        const start=performance.now()
        for(let i=0;i<4;i++)s.draw(out)
        out.getImageData(0,0,1,1)
        return (performance.now()-start)/4
      }
      drawAt(a,out);drawAt(b,out)
      const aa=[],bb=[]
      for(let j=0;j<5;j++){
        if(j%2){aa.push(time(a));bb.push(time(b))}
        else{bb.push(time(b));aa.push(time(a))}
      }
      const mid=v=>[...v].sort((p,q)=>p-q)[2]
      timings.push({look:cfg.look,aa,bb,extra:mid(bb)-mid(aa)})
    }
    a.reset();b.reset()
    if(JSON.stringify(a.snapshot())!==JSON.stringify(b.snapshot()))throw Error('reset '+cfg.engine)
    return drift
  }
  const drift=modes.map(mode=>one({...cfg,...mode}))
  return {cfg,drift,timings}
}
await launch(async({version,invoke,sources,errors,outside})=>{
 const results=[]
 for(const cfg of rows){
   const sample=['deduce','dispatch','merge','deck','quest','logic'].includes(cfg.engine)
   const v=await invoke(compare,cfg,[modes.night,modes.mono],sample)
   results.push(v)
 }
 const delta=results.flatMap(r=>r.timings.map(v=>v.extra)).sort((a,b)=>a-b)
 const extraMs={median:(delta[5]+delta[6])/2,max:delta.at(-1)}
 await save('bridge.json',{version,sources,results,extraMs,errors,outside,cpu:process.argv.includes('--cpu')})
 console.log('scenes',results.length*2,'timings',extraMs,'repeat max mean',...['stock','guard'].map(k=>Math.max(...results.flatMap(r=>r.drift.map(v=>v[k].mean)))))
 assert.equal(results.length,23)
},{trial:true})

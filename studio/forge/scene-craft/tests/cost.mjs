import {launch,output} from './browser.mjs'
import assert from 'node:assert/strict'
const save=await output('cost')
await launch(async({invoke,sources,version,errors,outside})=>{
 const log=[]
 for(const e of ['story','quest','collect','expedition']){
  const row=await invoke(e=>{
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    const image=()=>new Uint32Array(ctx.getImageData(0,0,960,540).data.buffer)
    const flush=()=>ctx.getImageData(16,15,1,1)
    const c={engine:e,pattern:'sweep',world:'neon',difficulty:'normal',seed:4661,feel:'snap',target:5,look:'clean'}
    const scene=games[e](c),checks=[]
    for(const q of [{},{still:true},{quality:'low'},{quality:'high'}]){
      const layer=tools.sceneCraft(c,q)
      if(!layer.drawScene(ctx,scene,0))throw Error('no layer')
      const before=image()
      layer.drawScene(ctx,scene,1.24)
      const next=image()
      let changed=0
      for(let k=0;k<before.length;k++)if(before[k]!==next[k])changed++
      if((!q.still&&q.quality!=='low')!==(changed>0))throw Error('time motion '+e)
      checks.push({q,changed})
    }
    const runs=['current','normal','low','high'].map(mode=>{
      window.quality={quality:mode}
      const game=(mode==='current'?standard:variant)(games[e])(c)
      for(let i=0;i<90;i++)game.step(1/60,{action:i===1&&e==='quest',right:e==='quest',down:e==='expedition'&&i<25})
      const start=performance.now()
      game.draw(ctx);flush()
      const coldMs=performance.now()-start
      for(let i=0;i<6;i++)game.draw(ctx)
      flush()
      return {mode,game,coldMs,groups:[]}
    })
    for(let j=0;j<12;j++){
      for(let k=0;k<4;k++){
        const r=runs[(k+j)%4],a=performance.now()
        for(let i=0;i<4;i++){r.game.draw(ctx);flush()}
        r.groups.push((performance.now()-a)/4)
      }
    }
    const groups=runs.map(({mode,coldMs,groups})=>{
      const v=groups.slice().sort((a,b)=>a-b)
      return {mode,coldMs,median:+((v[5]+v[6])/2).toFixed(3),p90:+v[10].toFixed(3),groups}
    })
    return {c,checks,groups}
  },e)
  assert.equal(row.checks.length,4)
  log.push(row)
  console.log(e,row.groups.map(r=>r.mode+' '+r.median+'/'+r.p90).join(' · '))
 }
 await save('records.json',{log,version,sources,errors,outside})
},true)

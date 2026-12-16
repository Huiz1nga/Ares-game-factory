import {launch,output} from './browser.mjs'
import assert from 'node:assert/strict'
const save=await output('matrix')
const url=new URL('../index.html',import.meta.url).href
await launch(async({version,call,js,invoke})=>{
  await call('Page.navigate',{url})
  for(let k=0;k<80&&!await js('document.readyState==="complete" && !!document.querySelector("#mount canvas")');k++)
    await new Promise(resolve=>setTimeout(resolve,50))
  assert.ok(await js('typeof player!=="undefined"&&!!player'))
  const all=[]
  for(const engine of ['expedition','collect','story','quest']){
    for(const world of ['ink','neon','alpine','dusk']){
      const batch=await invoke((engine,world)=>{
        const protectFrom={expedition:468,collect:432,story:315,quest:388}[engine]
        const list=[],same=(u,v)=>JSON.stringify(u)===JSON.stringify(v)
        const make=()=>{
          const c=document.createElement('canvas');c.width=960;c.height=540
          return c.getContext('2d',{alpha:false,willReadFrequently:true})
        }
        const a=make(),b=make(),original=make()
        const pixels=ctx=>new Uint32Array(ctx.getImageData(0,0,960,540).data.buffer)
        for(const look of ['','paper','deep','mono'])for(const pattern of ['sweep','switch','pulse']){
          const config={engine,world,pattern,feel:'flow',difficulty:'normal',target:5,seed:467,...look?{look}:{}}
          const baseline=decorate(games[engine])(config)
          const test=createPair(config,{create:games[engine],decorate,craft:sceneCraft,signal:createSignalAid})
          const start=JSON.stringify(test.snapshot())
          for(const frame of [0,96]){
            for(let i=0;i<frame;i++){
              const input=engine==='expedition'?{down:i<43,right:i>=50}:
                engine==='collect'?{right:i<16,down:i>50&&i<65}:
                engine==='story'?{action:i===0||i===25||i===60,right:i===16}:
                {action:i===0||i===26||i===66,right:i>30}
              baseline.step(1/60,{...input});test.step(1/60,input)
            }
            const before=test.snapshot()
            baseline.draw(original)
            const {applied,notice}=test.drawBoth(a,b)
            const after=test.snapshot()
            const A=pixels(a),B=pixels(b),O=pixels(original)
            let different=0,protectedChanges=0,baselineChanges=0,bottom=-1
            for(let i=0;i<A.length;i++){
              if(O[i]!==A[i])baselineChanges++
              if(A[i]!==B[i]){
                different++;bottom=Math.floor(i/960)
                if(bottom>=protectFrom)protectedChanges++
              }
            }
            list.push({engine,world,pattern,look,frame,applied,sameState:same(after,baseline.snapshot()),readOnly:same(before,after),
              different,bottom,protectedChanges,baselineChanges,notice})
          }
          test.reset()
          if(JSON.stringify(test.snapshot())!==start)throw Error('Reset diverged')
        }
        return list
      },engine,world)
      all.push(...batch)
    }
    const rows=all.filter(q=>q.engine===engine)
    console.log(engine,rows.length,'frames, max y',Math.max(...rows.map(r=>r.bottom)),'min changed',Math.min(...rows.map(r=>r.different)))
  }
  const excluded=await js(`(()=>{const c=settings(),test=createPair(c,{create:games[c.engine],decorate,craft:()=>null,signal:()=>null})
    const ctx=()=>new OffscreenCanvas(960,540).getContext('2d')
    const a=ctx(),b=ctx(),report=test.drawBoth(a,b),one=a.getImageData(0,0,960,540).data,two=b.getImageData(0,0,960,540).data
    return !report.applied&&one.every((v,i)=>two[i]===v)})()`)
  const bad=all.filter(q=>!q.applied||!q.sameState||!q.readOnly||q.protectedChanges||q.baselineChanges||!q.different)
  await save('matrix.json',{version,inputs:await js('inputs'),excluded,frames:all.length,failures:bad.length,rows:all})
  console.log('Invalid pairs',bad.length,bad.slice(0,2))
  assert.equal(all.length,384)
  assert.ok(excluded)
  assert.equal(bad.length,0)
})

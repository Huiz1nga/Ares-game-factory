import assert from 'node:assert/strict'
import {launch,output} from './browser.mjs'
// Run with --cpu for repeatable 2D raster comparisons. No browser server.
const save=await output('verified')
const engines=['story','quest','traverse'],worlds=['ink','alpine','dusk','neon']
const grade=['#152544','#5a6590','#ffd09c',36,34,42,-7]
await launch(async({version,invoke,js,sources,errors,outside})=>{
  const records=[]
  for(const engine of engines)for(const world of worlds){
    const result=await invoke((engine,world,grade)=>{
      function canvas(){
        const v=document.createElement('canvas');v.width=960;v.height=540
        return v.getContext('2d',{willReadFrequently:true})
      }
      const data=g=>g.getImageData(0,0,960,540).data
      const A=canvas(),B=canvas(),C=canvas(),M=canvas()
      const result=[],timesA=[],timesB=[]
      for(const [i,pattern] of ['sweep','switch','pulse'].entries()){
        const c={engine,world,pattern,target:[5,3,7][i],seed:[7945,58,9520][i],difficulty:['normal','hard','easy'][i],
          feel:['flow','weight','snap'][i],look:[null,'deep','noir'][i],grade:i===2?grade:null}
        // The reference is the unmodified decorator. In B only the sky
        // provider is different. C checks the public production layer entry.
        window.vary=places
        const ref=standard(games[engine])(c)
        const prod=preview(games[engine])(c)
        const layer=alt(c)
        let applied=false
        window.vary=()=>({drawScene(ctx,scene,time){applied=layer.drawScene(ctx,scene,time)}})
        const trial=preview(games[engine])(c)
        const raw=games[engine](c)
        const start=JSON.stringify(ref.snapshot())
        // Redraw the actual engine to transparent, omitting sky images, so
        // fully opaque actor pixels can be compared without hard-coded masks.
        let plate=null
        const mask=new Proxy({},{
          get(obj,key){
            if(key==='drawImage')return (image,...args)=>{
              if(!plate){plate=image;M.clearRect(0,0,960,540)}
              if(image!==plate)M.drawImage(image,...args)
            }
            if(Object.hasOwn(obj,key))return obj[key]
            const f=M[key]
            return typeof f==='function'?(obj[key]=f.bind(M)):f
          },set(o,key,value){M[key]=value;return true}
        })
        function paint(t,probe){
          for(const g of [A,B,C,M])g.clearRect(0,0,960,540)
          const before=JSON.stringify(ref.snapshot())
          applied=false
          ref.draw(A);prod.draw(C);trial.draw(B)
          if(!applied)throw Error('Missing sky '+engine+' '+world+' '+t)
          const snapshot=trial.snapshot()
          if(before!==JSON.stringify(snapshot)||before!==JSON.stringify(ref.snapshot()))throw Error('changed state')
          const a=data(A),b=data(B),p=data(C)
          let m
          if(!i){
            plate=null
            raw.draw(mask)
            if(!plate)throw Error('Missing mask')
            m=data(M)
          }
          let change=0,reference=0,below=0,opaque=0,drift=0,max=0
          const bottom={story:316,quest:352,traverse:188}[engine]*960*4
          for(let k=0;k<a.length;k+=4){
            if(a[k]!==p[k]||a[k+1]!==p[k+1]||a[k+2]!==p[k+2])reference++
            const d=Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]))
            if(d)change++
            if(d&&k>=bottom)below++
            if(m&&m[k+3]===255&&k<bottom){
              opaque++
              if(d){drift++;max=Math.max(max,d)}
            }
          }
          result.push({pattern,look:c.look,t,phase:snapshot.phase,score:snapshot.score,reference,below,change,opaque,drift,max})
          if(probe){
            for(let j=0;j<5;j++){
              const t=performance.now()
              ref.draw(A);const r=performance.now()
              trial.draw(B);const q=performance.now()
              timesA.push(r-t);timesB.push(q-r)
            }
          }
        }
        paint(0,false)
        for(let t=1;t<=187;t++){
          const k=engine==='story'?{right:t===35,action:t===59||t===97}:
            engine==='quest'?{right:t>4,action:t===2||t===68||t===126}:
            {up:true,left:t>=40&&t<68,action:t===14}
          for(const s of [ref,trial,prod,raw])s.step(1/60,k)
          if(t===72||t===187)paint(t,!i&&t===187)
        }
        for(const s of [ref,trial,prod,raw])s.reset()
        if(JSON.stringify(trial.snapshot())!==start)throw Error('reset')
        paint('reset',false)
      }
      const median=a=>a.sort((u,v)=>u-v)[2].toFixed(2)
      return {engine,world,baseline:places({engine,world})?.summary||'native',candidate:alt({engine,world}).summary,
        result,medianMs:[median(timesA),median(timesB)]}
    },engine,world,grade)
    records.push(result)
    console.log(engine,world,result.medianMs.join('/'),...['reference','below','max'].map(key=>Math.max(...result.result.map(x=>x[key]))))
  }
  const rows=records.flatMap(v=>v.result)
  const summary={cases:rows.length,referenceMismatch:rows.filter(x=>x.reference).length,belowMismatch:rows.filter(x=>x.below).length,
    opaquePixels:rows.reduce((n,x)=>n+x.opaque,0),opaqueMismatch:rows.reduce((n,x)=>n+x.drift,0),
    maxDelta:Math.max(...rows.map(x=>x.max)),unchanged:rows.filter(x=>!x.change).length}
  console.log(summary)
  await save('results.json',{version,sources,grade,summary,records,errors,outside})
  assert.equal(summary.referenceMismatch,0)
  assert.equal(summary.belowMismatch,0)
  assert.equal(summary.unchanged,0)
  assert.ok(summary.maxDelta<=3)
},true)

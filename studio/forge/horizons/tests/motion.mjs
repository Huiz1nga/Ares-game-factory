import {launch,output} from './browser.mjs'
import assert from 'node:assert/strict'
await launch(async({version,invoke,errors,sources})=>{
  const results=await invoke(()=>{
    const list=[]
    const same=(a,b)=>a.every((v,i)=>v===b[i])
    for(const engine of ['story','quest','traverse'])for(const world of ['ink','alpine','dusk','neon']){
      const c={engine,world,seed:4576,pattern:'pulse',feel:'snap',difficulty:'easy',target:5}
      const s=games[engine](c),p=alt(c,s),fixed=alt({...c,reducedMotion:true},s)
      const surface=new OffscreenCanvas(960,540).getContext('2d',{willReadFrequently:true})
      for(let i=0;i<58;i++)s.step(1/60,engine==='traverse'?{up:true}:{action:i===1,right:i>2})
      const state=JSON.stringify(s.snapshot())
      function capture(x,t){
        surface.clearRect(0,0,960,540)
        if(!x.draw(surface,null,t))throw Error('not drawn')
        return surface.getImageData(0,0,960,540).data
      }
      const a=capture(p,0),b=capture(p,1.75),r=capture(p,0)
      let changed=0
      for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])changed++
      const never=alt(c)
      let called=0
      const rejected=!never.drawScene(surface,{draw(ctx){called++;ctx.drawImage(new OffscreenCanvas(300,50),0,0)}},0)
      const row={engine,world,changed,repeat:same(a,r),reduced:same(capture(fixed,0),capture(fixed,1.75)),
        state:state===JSON.stringify(s.snapshot()),rejected:rejected&&called===1}
      if(engine==='quest'){
        // Alignment contract on a blank tile pair, not a gameplay screenshot.
        const tile=new OffscreenCanvas(1540,415)
        const pair=dx=>({draw(ctx){
          ctx.drawImage(tile,dx,0);if(dx+1540<960)ctx.drawImage(tile,dx+1540,0)
        }})
        const l=alt(c,pair(-1441)),l2=alt(c,pair(0))
        const end=capture(l,1.1),start=capture(l2,1.1)
        row.diff=0;row.delta=0;row.bounds=[960,0,540,0]
        for(let y=0;y<351;y++)for(let x=0;x<861;x++){
          const i=(960*y+x)*4
          for(let k=i;k<i+4;k++)if(start[k]!==end[k+99*4]){
            row.diff++
            row.bounds=[Math.min(x,row.bounds[0]),Math.max(x,row.bounds[1]),Math.min(y,row.bounds[2]),Math.max(y,row.bounds[3])]
            row.delta=Math.max(row.delta,Math.abs(start[k]-end[k+99*4]))
          }
        }
        row.wrap=row.diff===0
      }
      list.push(row)
    }
    return list
  })
  const save=await output('motion')
  await save('results.json',{version,sources,errors,results})
  console.table(results)
  for(const r of results)assert.ok(r.changed>0&&r.repeat&&r.reduced&&r.state&&r.rejected&&r.wrap!==false)
},true)

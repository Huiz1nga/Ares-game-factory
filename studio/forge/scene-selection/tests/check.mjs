import assert from 'node:assert/strict'
import {launch,output,hash} from './browser.mjs'
import {readFile} from 'node:fs/promises'
const save=await output('check')
const doc=new URL(process.argv.includes('--recheck')?'../evidence/repeat.html':'../index.html',import.meta.url)
await launch(async({js,call,invoke,version,errors,outside})=>{
  await call('Page.navigate',{url:doc.href})
  for(let n=0;n<100&&!await js('!!document.querySelector("#mount canvas")');n++)await new Promise(r=>setTimeout(r,50))
  assert.deepEqual(errors,[])
  const source=await js('inputs')
  assert.equal(source.candidate,hash(await readFile(new URL('../index.mjs',import.meta.url))))
  const rows=[]
  for(const engine of ['quest','story'])for(const world of ['ink','alpine','dusk','neon']){
    const batch=await invoke((engine,world)=>{
      const make=()=>new OffscreenCanvas(960,540).getContext('2d',{willReadFrequently:true})
      const a=make(),b=make(),mask=make()
      const buffer=g=>g.getImageData(0,0,960,540).data
      const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
      const party=engine==='quest'
      const boundary=party?388:315
      // Draw the original engine without its sky pass, to observe the
      // opaque foreground independently of the art selector. No production hook.
      function silhouette(ctx,game){
        ctx.clearRect(0,0,960,540)
        let sky=0
        game.draw(new Proxy({},{
          get(_,key){
            if(key==='drawImage')return (img,...args)=>{
              if(img.width===(party?1540:960)&&img.height===(party?415:340)){sky++;return}
              ctx.drawImage(img,...args)
            }
            if(key==='fillRect')return (x,y,w,h)=>{
              if(!sky&&x===0&&y===0&&w===960&&h===540)return
              ctx.fillRect(x,y,w,h)
            }
            const v=ctx[key];return typeof v==='function'?v.bind(ctx):v
          },
          set(_,key,v){ctx[key]=v;return true}
        }))
        if(!sky)throw Error('Missing native sky')
        return buffer(ctx)
      }
      const out=[]
      for(const pattern of ['sweep','switch','pulse'])for(const look of ['','mono','paper','deep']){
        const c={...config(),engine,world,pattern,look}
        const ref=decorate(games[engine])(c)
        const candidate=selectScene(c)
        let applied=false,child
        const alt=decorate(core=>(child=games[engine](core)),true,{drawScene(...args){applied=candidate.drawScene(...args)}})(c)
        const fresh=ref.snapshot()
        let tick=0
        for(const end of [0,31,61,112]){
          while(tick<end){
            const keys={action:tick===0||tick===(party?47:56),right:party?tick>2:tick>11&&tick<16}
            ref.step(1/60,keys);alt.step(1/60,keys);tick++
          }
          const snapshot=alt.snapshot()
          applied=false;ref.draw(a);alt.draw(b)
          const same=eq(snapshot,alt.snapshot())&&eq(snapshot,ref.snapshot())
          const A=buffer(a),B=buffer(b)
          const fg=!look?silhouette(mask,child):null
          let diff=0,last=-1,protectedChanges=0,opaque=0,opaqueDiff=0,maxError=0
          for(let n=0;n<A.length;n+=4){
            const delta=Math.max(Math.abs(A[n]-B[n]),Math.abs(A[n+1]-B[n+1]),Math.abs(A[n+2]-B[n+2]))
            if(delta){
              diff++;last=Math.floor(n/3840)
              if(last>=boundary)protectedChanges++
            }
            if(fg&&n<3840*boundary&&fg[n+3]===255){
              opaque++
              if(delta){opaqueDiff++;maxError=Math.max(maxError,delta)}
            }
          }
          out.push({engine,world,pattern,look,end,phase:snapshot.phase,stars:snapshot.stars,x:snapshot.x,score:snapshot.score,
            same,applied,diff,last,protectedChanges,opaque,opaqueDiff,maxError})
        }
        ref.reset();alt.reset()
        if(!eq(fresh,ref.snapshot())||!eq(fresh,alt.snapshot()))throw Error('Reset did not restore')
      }
      return out
    },engine,world)
    rows.push(...batch)
    console.log(engine,world,batch.length,'max diff y',Math.max(...batch.map(r=>r.last)),'max foreground delta',Math.max(...batch.map(r=>r.maxError)))
  }
  const options=await invoke(()=>{
    const ctx=new OffscreenCanvas(960,540).getContext('2d',{willReadFrequently:true})
    const rec=[]
    const c=config(),raw=games.quest(c)
    for(const o of [{quality:'low'},{still:true},{quality:'high'},{}]){
      const view=selectScene(c,o)
      const draw=t=>{if(!view.drawScene(ctx,raw,t))throw Error('Missing pass')}
      draw(0);const a=ctx.getImageData(0,0,960,540).data
      draw(1.2);const b=ctx.getImageData(0,0,960,540).data
      const t=performance.now()
      for(let i=0;i<40;i++)draw(i/60)
      ctx.getImageData(0,0,2,2)
      rec.push({o,still:a.every((v,i)=>v===b[i]),msPerDraw:(performance.now()-t)/40})
    }
    let count=0
    const v=selectScene(c)
    const mock={draw(g){count++;g.drawImage(new OffscreenCanvas(123,24),0,0)}}
    const bad=v.drawScene(ctx,mock)
    const canvas=new OffscreenCanvas(1540,415)
    const half=v.drawScene(ctx,{draw:g=>g.drawImage(canvas,-1320,0)})
    const both=v.drawScene(ctx,{draw(g){g.drawImage(canvas,-1320,0);g.drawImage(canvas,220,0)}})
    return {rec,count,bad,half,both,off:!selectScene(c,{quality:'off'}),unsupported:!selectScene({...c,engine:'traverse'})}
  })
  const invalid=rows.filter(r=>!r.applied||!r.same||!r.diff||r.protectedChanges||r.maxError>2||!r.look&&!r.opaque)
  await save('frames.json',{version,source,page:hash(await readFile(doc)),errors,outside,frames:rows.length,invalid:invalid.length,options,rows})
  console.log('samples',rows.length,'invalid',invalid.length,invalid[0]||'',options)
  assert.deepEqual(options.rec.map(x=>x.still),[true,true,false,false])
  assert.ok(options.unsupported&&options.off&&!options.bad&&!options.half&&options.both&&options.count===1)
  assert.equal(rows.length,384);assert.equal(invalid.length,0)
})

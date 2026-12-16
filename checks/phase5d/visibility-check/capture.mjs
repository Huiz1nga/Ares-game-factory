// Q: production versus an identical world without protection. No game code is
// rewritten. Readback and suppressing text are confined to this measurement.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {launch,output,hash} from './lab.mjs'
import {rows,modes,cross,extended,selected,retained} from './spec.mjs'
const save=await output('capture-'+Date.now())
const read=p=>readFile(new URL(p,import.meta.url))
const file=async p=>(await read('../../../studio/forge/'+p+'.mjs')).toString().replaceAll('\r','')
const finish=await file('finish'),visibility=await file('visibility')
const inlined=finish.includes(visibility.replace('export function protect','function protect').trim())
assert.ok(inlined,'The two current versions of protection differ; inspect before reuse.')
function checkFrame(cfg,variants,previous,focus,old){
  return (async()=>{
    const game=games[cfg.engine],demo=makeDemo(cfg)
    const t=Math.floor(demo.frames*.58),tape=Array.from({length:t},(_,n)=>demo.keys(n))
    const plain=decorate(game),unprotected=decorate(plain,false)
    const original=game(cfg),initial=JSON.stringify(original.snapshot())
    function step(scene){
      for(const input of tape)scene.step(1/60,input)
      return scene
    }
    const expected=JSON.stringify(step(original).snapshot())
    const out=make(960,540,true),small=make(352,198,true)
    const full=focus?make(960,1620,true):null
    const panel=focus?make(1056,198,true):null
    const outImage=(g,w,h)=>g.getImageData(0,0,w,h).data
    let count=0,states=0
    const noText=new Proxy(out,{
      get(o,k){
        if(k==='fillText'||k==='strokeText')return ()=>{count++}
        const v=o[k];return typeof v==='function'?v.bind(o):v
      },
      set(o,k,v){o[k]=v;return true}
    })
    function frame(scene,ctx){
      out.clearRect(0,0,960,540)
      scene.draw(ctx)
      small.drawImage(out.canvas,0,0,352,198)
      return outImage(small,352,198)
    }
    function record(create,config,slot){
      const scene=step(create(config))
      const color=frame(scene,out)
      if(slot!==null&&full){
        full.drawImage(out.canvas,0,slot*540)
        panel.drawImage(small.canvas,slot*352,0)
      }
      count=0
      const erased=frame(scene,noText)
      if(JSON.stringify(scene.snapshot())!==expected)throw Error('Snapshot drift '+cfg.engine)
      scene.reset()
      if(JSON.stringify(scene.snapshot())!==initial)throw Error('Reset drift '+cfg.engine)
      states++
      return {color,erased,count}
    }
    let prior
    if(old){
      const im=document.createElement('img')
      im.src='data:image/png;base64,'+old
      await im.decode()
      if(im.naturalWidth!==1056||im.naturalHeight!==(previous.length*202))throw Error('Unexpected contact sheet')
      prior=make(im.naturalWidth,im.naturalHeight,true)
      prior.drawImage(im,0,0)
    }
    const base=record(plain,cfg,0)
    const lum=(p,i)=>(54*p[i]+183*p[i+1]+19*p[i+2])/256
    const rnd=x=>Math.round(x*1000)/1000
    function stats({color:d,erased:e,count}){
      let den=0,lit=0,diff=0,tp=0,num=0
      const raw=base.color
      let sum=0,energy=0,inner=0,innerEnergy=0,central=0
      for(let i=0;i<raw.length;i+=4){
        const b=lum(raw,i),v=lum(d,i),ink=Math.abs(b-lum(base.erased,i))
        lit+=v
        if(ink>=24){den+=ink;num+=Math.abs(v-lum(e,i));tp++}
        diff+=Math.abs(raw[i]-d[i])+Math.abs(raw[i+1]-d[i+1])+Math.abs(raw[i+2]-d[i+2])
        const rg=raw[i]-raw[i+1],gb=raw[i+1]-raw[i+2],br=raw[i+2]-raw[i]
        if(Math.max(Math.abs(rg),Math.abs(gb),Math.abs(br))<60)continue
        const a=(d[i]-d[i+1])*rg+(d[i+1]-d[i+2])*gb+(d[i+2]-d[i])*br
        const b2=rg*rg+gb*gb+br*br
        sum+=a;energy+=b2
        const x=(i/4)%352,y=Math.floor(i/1408)
        if(x>=88&&x<264&&y>=40&&y<158){inner+=a;innerEnergy+=b2;central++}
      }
      return {calls:count,textPixels:tp,luma:rnd(lit/(352*198)),text:tp?rnd(num/den):null,
        color:energy?rnd(sum/energy):null,center:innerEnergy?rnd(inner/innerEnergy):null,central,
        distance:rnd(diff/(352*198*3))}
    }
    function delta(d,p){
      let changed=0,peak=0,sum=0
      for(let i=0;i<d.length;i+=4){
        const r=Math.abs(d[i]-p[i]),g=Math.abs(d[i+1]-p[i+1]),b=Math.abs(d[i+2]-p[i+2])
        if(r+g+b)changed++
        peak=Math.max(peak,r,g,b);sum+=r+g+b
      }
      return {changed,peak,mean:rnd(sum/(352*198*3))}
    }
    const trace=[]
    const thumb=make(3*264,149,true)
    let same
    for(const [id,style] of variants){
      const v={...cfg,...style}
      const left=id==='base'?base:record(unprotected,v,id===focus?1:null)
      const right=id==='base'?base:record(plain,v,id===focus?2:null)
      const data={id,guard:!!visibility(v),before:stats(left),production:stats(right),effect:delta(left.color,right.color)}
      if(id==='night'){
        for(const [j,ref] of [base,left,right].entries()){
          small.putImageData(new ImageData(ref.color,352,198),0,0)
          thumb.drawImage(small.canvas,j*264,0,264,149)
        }
      }
      if(prior&&previous.includes(id)){
        const y=previous.indexOf(id)*202
        data.old=[base,left,right].map((ref,i)=>delta(ref.color,prior.getImageData(i*352,y,352,198).data))
      }
      if(id===focus){
        const a=record(plain,v,null)
        same=delta(a.color,right.color)
      }
      trace.push(data)
    }
    const b64=(c,mime='image/png')=>c.canvas.toDataURL(mime,.97).split(',')[1]
    return {trace,t,states,same,status:original.snapshot().status,reading:demo.metric(original.snapshot()),
      thumb:b64(thumb),full:full&&b64(full,'image/webp'),panel:panel&&b64(panel)}
  })()
}
async function capture(invoke,cfg,main){
  const engine=cfg.engine
  const keys=main?(extended.includes(engine)?Object.keys(modes):cross):['base','night','mono']
  const previous=main&&retained[engine]||[]
  const old=previous.length?await read('../role-portraits/evidence/'+engine+'-trial.png'):null
  const focus=main&&selected[engine]||null
  const {full,panel,thumb,...data}=await invoke(checkFrame,cfg,keys.map(id=>[id,modes[id]]),previous,focus,old?.toString('base64'))
  const images=[]
  if(focus)for(const [ext,bytes] of [['webp',full],['png',panel]]){
    const name=engine+'-'+focus+'.'+ext
    images.push({name,sha256:await save(name,bytes)})
  }
  return {thumb,data:{cfg,focus,prior:old?hash(old):null,images,...data}}
}
async function stack(images){
  const g=make(792,images.length*152,true)
  for(const [i,data] of images.entries()){
    const im=document.createElement('img')
    im.src='data:image/png;base64,'+data
    await im.decode();g.drawImage(im,0,i*152)
  }
  return g.canvas.toDataURL('image/jpeg',.96).split(',')[1]
}
await launch(async({invoke,version,errors,outside,sources})=>{
  const results=[],variants=[],overview=[]
  const queue=[]
  for(const [i,cfg] of rows.entries()){
    const {thumb,data}=await capture(invoke,cfg,true)
    results.push(data);queue.push(thumb)
    if(queue.length===5||i===rows.length-1){
      const name='group-'+overview.length+'.jpg',bytes=await invoke(stack,queue)
      overview.push({name,sha256:await save(name,bytes)})
      queue.length=0
    }
    console.log(cfg.engine,data.states,'old pixel differences',data.trace.flatMap(f=>f.old||[]).reduce((a,f)=>a+f.changed,0))
  }
  for(const ref of rows.slice(0,4))for(const pattern of ['sweep','switch','pulse']){
    if(pattern===ref.pattern)continue
    const cfg={...ref,pattern,world:pattern==='sweep'?'dusk':'alpine',seed:1823,feel:'snap',target:7}
    variants.push((await capture(invoke,cfg,false)).data)
  }
  await save('readings.json',{version,cpu:process.argv.includes('--cpu'),inlined,sources,errors,outside,results,variants,overview,modes})
})

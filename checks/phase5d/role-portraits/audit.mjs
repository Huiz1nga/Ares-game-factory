// Frozen-clock visual probes. Only the test reads pixels or suppresses text.
import {launch,output} from './lab.mjs'
import {rows,modes,cross,extended,labels} from './spec.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const save=await output('audit-'+Date.now())
const root='../../../studio/forge/'
const read=async p=>(await readFile(new URL(root+p,import.meta.url),'utf8')).replaceAll('\r\n','\n')
const release=await read('finish.mjs'),m=(await read('landmarks-plus/index.mjs')).replaceAll('export function','function').trim()
const integrated=release.includes(m)&&release.includes('secondary(config)')
assert.ok(integrated,'Production is missing the M layer or has a new adapter. Recheck before running.')
function evaluate(cfg,versions,gallery,examples){
  const demo=makeDemo(cfg),tick=Math.floor(demo.frames*.58),baseScene=games[cfg.engine]
  const size=[352,198],thumb=make(...size,true),large=make(960,540,true)
  const grid=gallery?make(4*352,6*202):null
  const page=examples?.length?make(3*352,examples.length*202):null
  const photos={},nativeFrames={},findings=[]
  const tape=Array.from({length:tick},(_,t)=>demo.keys(t))
  const factory=decorate(baseScene)
  const freeze=s=>{for(const k of tape)s.step(1/60,k);return s}
  const raw=freeze(factory(cfg)),expected=JSON.stringify(raw.snapshot())
  const screen=()=>{thumb.drawImage(large.canvas,0,0,...size);return thumb.getImageData(0,0,...size).data}
  let hidden=0
  const silent=new Proxy(large,{
    get(ctx,k){
      if(k==='fillText'||k==='strokeText')return ()=>{hidden++}
      const f=ctx[k]
      return typeof f==='function'?f.bind(ctx):f
    },
    set(ctx,key,v){ctx[key]=v;return true}
  })
  const Y=(d,i)=>(54*d[i]+183*d[i+1]+19*d[i+2])/256
  const r=v=>Math.round(v*1000)/1000
  let root,plain
  function measure(d,n){
    let total=0,text=0,baseInk=0,outInk=0,color=0,baseColor=0,change=0,dim=0
    for(let i=0;i<d.length;i+=4){
      const y=Y(d,i),b=Y(root,i),t=Math.abs(b-Y(plain,i))
      total+=y
      if(y<48)dim++
      if(t>=24){
        baseInk+=t;outInk+=Math.abs(y-Y(n,i));text++
      }
      const rg=root[i]-root[i+1],gb=root[i+1]-root[i+2],br=root[i+2]-root[i]
      if(Math.max(Math.abs(rg),Math.abs(gb),Math.abs(br))>=60){
        color+=(d[i]-d[i+1])*rg+(d[i+1]-d[i+2])*gb+(d[i+2]-d[i])*br
        baseColor+=rg*rg+gb*gb+br*br
      }
      change+=Math.abs(d[i]-root[i])+Math.abs(d[i+1]-root[i+1])+Math.abs(d[i+2]-root[i+2])
    }
    const count=d.length/4
    return {luma:r(total/count),below48:r(dim/count),rgbChange:r(change/count/3),textPixels:text,
      textSignal:text?r(outInk/baseInk):null,colorSignal:baseColor?r(color/baseColor):null}
  }
  function metric(d,n){
    let total=0
    for(let i=0;i<d.length;i++)if(i%4!==3)total+=Math.abs(d[i]-n[i])
    return r(total/d.length*4/3)
  }
  function drawAt(target,x,y){if(target)target.drawImage(large.canvas,x*352,y*202,...size)}
  // The inner decorator retains today's real L / M / vista selection. The
  // outer one applies today's actual brush after capturing that same image.
  for(const [i,[name,style]] of versions.entries()){
    const config={...cfg,...style},guard=protect(config)
    const comparison=examples?.indexOf(name)??-1
    const create=core=>{
      const scene=factory(core)
      return {...scene,draw(ctx){
        scene.draw(ctx)
        if(guard&&!guard.capture(ctx))throw Error('capture failed')
      }}
    }
    const subject=freeze(decorate(create,false)(config))
    if(JSON.stringify(subject.snapshot())!==expected)throw Error('state changed '+cfg.engine+name)
    // Render once normally, then once suppressing only public text calls.
    const trial=(ctx,isSilent)=>{
      large.clearRect(0,0,960,540)
      subject.draw(ctx)
      if(!isSilent){
        drawAt(grid,i%4,Math.floor(i/4))
        if(name==='base')for(let j=0;j<(examples?.length||0);j++)drawAt(page,0,j)
        if(comparison!==-1)drawAt(page,1,comparison)
      }
      const source=screen()
      if(guard&&!guard.finish(ctx))throw Error('finish must follow capture')
      if(!isSilent&&comparison!==-1)drawAt(page,2,comparison)
      return [source,screen()]
    }
    const [stock,candidate]=trial(large,false)
    hidden=0
    const [muted,subtracted]=trial(silent,true)
    if(name==='base'){root=stock;plain=muted}
    nativeFrames[name]=stock
    // Original production path at the same time, independent of the prototype.
    const live=freeze(factory(config))
    large.clearRect(0,0,960,540);live.draw(large)
    const nativeDelta=metric(stock,screen())
    if(JSON.stringify(live.snapshot())!==expected||JSON.stringify(subject.snapshot())!==expected)throw Error('state mismatch')
    const before=measure(stock,muted),after=measure(candidate,subtracted)
    findings.push({name,hidden,nativeDelta,before,after})
  }
  const pairs=[]
  for(const [a,b] of [['pastel','candy'],['noir','deep'],['tech','aurora'],['tech','ice'],['mono','spectrum'],['vintage','duskfilm'],['gallery','paper'],['deep','night'],['accent','spectrum'],['noir','rain']]){
    if(nativeFrames[a]&&nativeFrames[b])pairs.push([a,b,metric(nativeFrames[a],nativeFrames[b])])
  }
  const brushes=versions.slice(1,23).map(([k])=>k),matrix=[]
  if(brushes.length===22){
    for(const [i,a] of brushes.entries())for(const b of brushes.slice(i+1))
      matrix.push([a,b,metric(nativeFrames[a],nativeFrames[b])])
  }
  if(grid)photos.gallery=grid.canvas.toDataURL('image/jpeg',.96).split(',')[1]
  if(page)photos.panel=page.canvas.toDataURL('image/png').split(',')[1]
  return {cfg,tick,examples,pairs,matrix,findings,photos,metric:demo.metric(raw.snapshot())}
}
const special={
  deduce:['night','mono','pixel','tech'],dispatch:['night','noir','spectrum','accent'],
  deck:['night','noir','cosmos','mono'],merge:['mono','accent','cosmos','night'],
  quest:['night','mono','citrus','rain'],story:['night','mono'],logic:['mono','night'],workshop:['night','noir'],
  circuit:['mono','night'],settle:['night','cosmos'],idle:['mono','night']
}
await launch(async({version,invoke,errors,outside,sources})=>{
  const results=[],shots=[]
  for(const cfg of rows){
    const keys=extended.includes(cfg.engine)?Object.keys(modes):cross
    const {photos,...data}=await invoke(evaluate,cfg,keys.map(k=>[k,modes[k]]),['deduce','deck','quest'].includes(cfg.engine),special[cfg.engine])
    for(const [kind,bytes] of Object.entries(photos)){
      const file=cfg.engine+(kind==='gallery'?'-all.jpg':'-trial.png')
      shots.push({file,sha256:await save(file,bytes)})
    }
    results.push(data)
    console.log(cfg.engine,data.findings.length,'text',data.findings[0].before.textPixels,'drift',Math.max(...data.findings.map(f=>f.nativeDelta)))
  }
  const extra=[]
  // Other variants of the same high-density mechanisms; new world and seed.
  for(const ref of rows.slice(0,4))for(const variant of ['switch','sweep','pulse']){
    if(variant===ref.pattern)continue
    const cfg={...ref,pattern:variant,world:variant==='sweep'?'dusk':'alpine',seed:1823,feel:'snap',target:7}
    const keys=['base','night','mono']
    const {photos,...data}=await invoke(evaluate,cfg,keys.map(k=>[k,modes[k]]),false,null)
    extra.push(data)
  }
  await save('audit.json',{version,integrated,sources,cross,extended,modes,labels,results,extra,shots,errors,outside})
},{trial:true})

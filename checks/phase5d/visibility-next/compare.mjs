import {launch,hash,output} from './lab.mjs'
import {old,focus,extra,base,samples,modes,engines} from './settings.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const save=await output('compare-'+Date.now())
const cpu=process.argv.includes('--cpu')
const read=p=>readFile(new URL(p,import.meta.url))
// Bypass no gameplay state. Playback, measurement and image output all share
// the same fixed step count. In the fourth row reset the *same* guard instance.
async function inspect(cfg,style,sites,frame,prior,additional,control){
  const create=games[cfg.engine],demo=makeDemo(cfg),steps=frame??Math.floor(demo.frames*.58)
  const tape=Array.from({length:steps},(_,i)=>demo.keys(i))
  const styled={...cfg,...style}
  const data=(c,x=0,y=0,w=c.canvas.width,h=c.canvas.height)=>c.getImageData(x,y,w,h).data
  const run=scene=>{for(const keys of tape)scene.step(1/60,keys);return scene}
  const raw=run(create(cfg)),expected=JSON.stringify(raw.snapshot())
  const a=decorate(create)(styled),b=trial(create)(styled)
  const ctx=make(960,540,true),small=make(352,198,true)
  const hidden=new Proxy(ctx,{get(o,k){
    if(k==='fillText'||k==='strokeText')return ()=>{}
    const v=o[k];return typeof v==='function'?v.bind(o):v
  },set(o,k,v){o[k]=v;return true}})
  const countDelta=(one,two)=>{
    let sum=0,count=0,peak=0
    for(let i=0;i<one.length;i+=4){
      const r=Math.abs(one[i]-two[i]),g=Math.abs(one[i+1]-two[i+1]),b=Math.abs(one[i+2]-two[i+2])
      if(r+g+b)count++
      sum+=r+g+b;peak=Math.max(peak,r,g,b)
    }
    return {count,peak,mean:Math.round(10000*sum/(one.length*.75))/10000}
  }
  function shot(scene,omit){
    ctx.clearRect(0,0,960,540)
    scene.draw(omit?hidden:ctx)
    small.drawImage(ctx.canvas,0,0,352,198)
    return data(small)
  }
  function draw(scene){
    const shown=shot(scene,false)
    const full=sites||prior||additional?data(ctx):null
    const blank=control?null:shot(scene,true)
    if(JSON.stringify(scene.snapshot())!==expected)throw Error('Snapshot changed: '+cfg.engine)
    return {shown,full,blank}
  }
  const left=draw(run(a)),right=draw(run(b))
  const record={steps,delta:countDelta(left.shown,right.shown)}
  if(!control){
    const ref=draw(run(decorate(create)(cfg)))
    const luma=(p,i)=>(54*p[i]+183*p[i+1]+19*p[i+2])/256
    const d=(o,i)=>Math.abs(luma(o.shown,i)-luma(o.blank,i))
    let n=0,total=0,av=0,bv=0
    for(let i=0;i<left.shown.length;i+=4){
      const t=d(ref,i)
      if(t<24)continue
      n++;total+=t;av+=d(left,i);bv+=d(right,i)
    }
    const ratio=v=>n?Math.round(1000*v/total)/1000:null
    record.ink={n,current:ratio(av),candidate:ratio(bv)}
    if(sites){
      // Estimate the intended off-panel pixel level only for ordinary
      // source-over compositing (the dim and night modes used for the rooms).
      const graded=draw(run(decorate(decorate(create),false)(styled)))
      const alpha=style.grade?.[3]<32?.44:.31
      let oldExcess=0,excess=0,active=0
      for(const [x,y,w,h] of sites)for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++){
        const i=(v*960+u)*4
        const y0=luma(ref.full,i),y1=luma(graded.full,i)
        if(Math.abs(y0-y1)<20)continue
        const target=y0*alpha+y1*(1-alpha)
        oldExcess+=Math.abs(luma(left.full,i)-target)
        excess+=Math.abs(luma(right.full,i)-target)
        active++
      }
      record.exposed={n:active,current:+(oldExcess/active).toFixed(3),candidate:+(excess/active).toFixed(3)}
    }
  }
  if(prior||additional){
    const pair=make(704,198,true),full=make(960,1080,true)
    for(const [i,v] of [left,right].entries()){
      pair.putImageData(new ImageData(v.shown,352,198),i*352,0)
      full.putImageData(new ImageData(v.full,960,540),0,i*540)
    }
    record.panel=png(pair);record.full=png(full)
    record.status=compactStatus(cfg,a.snapshot())
  }
  if(prior){
    const old=new Image()
    old.src='data:image/png;base64,'+prior;await old.decode()
    const side=make(1056,198,true)
    side.drawImage(old,0,0)
    record.q=countDelta(left.shown,data(side,704,0,352,198))
  }
  if(cfg.engine==='survive'&&!control)record.cores=b.snapshot().cores
  a.reset();b.reset()
  const initial=JSON.stringify(create(cfg).snapshot())
  if([a,b].some(scene=>JSON.stringify(scene.snapshot())!==initial))throw Error('reset drift')
  if(cfg.engine==='survive'&&!control){
    const reset=shot(b,false)
    const fresh=shot(trial(create)(styled),false)
    record.reset=countDelta(reset,fresh)
  }
  return record
}
await launch(async({version,invoke,errors,outside,sources})=>{
 const runs=[],images=[]
 const changed=Object.keys(old).filter(key=>old[key]!==sources[key])
 assert.deepEqual(changed,[],'Production sources have changed since Q')
 async function scenario(cfg,mode,key,extraFrame=false,control=false){
   const q=key?focus[cfg.engine]:null
   const prior=q?await read('../visibility-check/evidence/'+key+'.png'):null
   const frame=extraFrame?null:q?.t
   const {panel,full,...stats}=await invoke(inspect,cfg,modes[mode],['night','noir'].includes(mode)?samples[cfg.engine]:null,frame,prior?.toString('base64'),extraFrame,control)
   if(panel)for(const [size,bytes] of [['pair',panel],['full',full]]){
     const name=(key??'extra-'+cfg.engine)+'-'+size+'.png'
     images.push({name,sha256:await save(name,bytes)})
   }
   if(q)assert.equal(hash(prior),q.images.find(im=>im.name===key+'.png').sha256)
   runs.push({cfg,mode,control,reference:key||null,prior:prior?hash(prior):null,...stats})
 }
 for(const engine of engines){
   const x=focus[engine]
   await scenario(x.cfg,x.focus,engine+'-'+x.focus)
 }
 for(const cfg of extra){
   const mode=cfg.engine==='survive'&&cfg.world==='dusk'?'mono':cfg.world==='alpine'?'noir':'night'
   await scenario(cfg,mode,null,cfg.pattern==='pulse'&&cfg.world==='alpine')
 }
 for(const cfg of base.filter(c=>!engines.includes(c.engine))){
   await scenario(cfg,'night',null,false,true)
 }
 const same=runs.filter(r=>r.q).map(r=>r.q.count)
 console.log('Frames',runs.length,'Q diff pixels',same,'control peak',Math.max(...runs.filter(r=>r.control).map(r=>r.delta.peak)))
 await save('comparison.json',{version,cpu,sources,errors,outside,runs,images})
})

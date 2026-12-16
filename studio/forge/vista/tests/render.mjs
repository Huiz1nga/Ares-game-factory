// Render both versions from each identical, real scene frame. No public server or asset loader.
import {launch,worlds,patterns,games,output} from './lab.mjs'
import assert from 'node:assert/strict'
const final=process.argv.includes('--final')
const save=await output('render',!final)
const times=[0,44,84]
const full=['collect-ink-pulse-44','tactics-alpine-switch-44','logic-neon-sweep-0','sport-dusk-pulse-84',
            'logic-ink-switch-84','tactics-ink-sweep-0','sport-alpine-pulse-44']
function setup(){
  window.frame=(cfg,tick)=>{
    const {engine,pattern,world}=cfg
    const scene=games[engine](cfg)
    const view=vistaFor(cfg)
    for(let t=0;t<tick;t++){
      const input=engine==='sport'?{action:t<42,right:t<12}:engine==='drive'?{right:t<5}:{right:t<22,action:t===40,up:t>=48&&t<65}
      scene.step(1/60,input)
    }
    const base=make(960,540,true),now=make(960,540,true)
    scene.draw(base)
    const snap=scene.snapshot(),state=JSON.stringify(snap)
    now.drawImage(base.canvas,0,0)
    now.globalAlpha=.5
    view?.draw(now,snap)
    if(now.globalAlpha!==.5||JSON.stringify(snap)!==state||JSON.stringify(scene.snapshot())!==state)throw Error('state changed')
    now.globalAlpha=1
    const pixels=g=>new Uint32Array(g.getImageData(0,0,960,540).data.buffer)
    const a=pixels(base),b=pixels(now)
    const right=world==='dusk'||world==='alpine'
    let changed=0,minX=960,maxX=-1,minY=540,maxY=-1
    for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
      const x=i%960,y=Math.floor(i/960)
      const allowed=engine==='logic'?y<78:
       engine==='sport'?pattern==='pulse'&&y<94:
       engine==='collect'?(world==='ink'?x>=192&&x<768:pattern==='pulse'&&x>=160&&x<800)&&y<(pattern==='pulse'?68:44):
       engine==='tactics'?y<488&&(right?x>=864:x<96):false
      if(!allowed)throw Error([engine,world,pattern,x,y].join('/'))
      changed++
      minX=Math.min(minX,x);maxX=Math.max(maxX,x)
      minY=Math.min(minY,y);maxY=Math.max(maxY,y)
    }
    const silent=engine==='logic'&&snap.status==='won'||engine==='sport'&&snap.last?.ok&&snap.phase==='result'
    if(!!changed!==!!(view&&!silent))throw Error('unexpected output '+[engine,pattern,world,tick,changed])
    const rec={engine,world,pattern,tick,status:snap.status,phase:snap.phase,summary:view?.summary??null,changed,
               bounds:changed?[minX,minY,maxX,maxY]:null}
    return {base,now,rec}
  }
}
function simulate(engine,worlds,patterns,times,full,extra){
  const small=make(352*patterns.length,198*4),original=make(352*patterns.length,198*4)
  const wide=make(960,4*102)
  const rows=[],images={}
  for(let j=0;j<worlds.length;j++)for(let k=0;k<patterns.length;k++)for(const tick of times){
    const world=worlds[j],pattern=patterns[k],key=[engine,world,pattern,tick].join('-')
    const cfg={engine,world,pattern,seed:42,difficulty:'normal',feel:'flow',target:5}
    const {base,now,rec}=frame(cfg,tick)
    rows.push(rec)
    if(tick===times[k]){
      original.drawImage(base.canvas,352*k,198*j,352,198)
      small.drawImage(now.canvas,352*k,198*j,352,198)
      if(k===2)wide.drawImage(now.canvas,0,0,960,102,0,102*j,960,102)
    }
    if(full.includes(key)||extra&&tick===44&&pattern==='pulse'){
      const pair=make(960,1080)
      pair.drawImage(base.canvas,0,0);pair.drawImage(now.canvas,0,540)
      images[key]=png(pair)
    }
  }
  return {rows,images,small:png(small),original:png(original),wide:png(wide)}
}
await launch(async({version,invoke,sources,errors,outside})=>{
  const report={version,sources,worlds,patterns,times,seed:42,feel:'flow',difficulty:'normal',target:5,errors,outside,
    frames:[],screens:{}}
  await invoke(setup)
  for(const name of games){
    const {rows,images,small,original,wide}=await invoke(simulate,name,worlds,patterns,times,full,!final)
    report.frames.push(...rows)
    images[name+'-before-352']=original
    if(name!=='drive'||!final)images[name+'-352']=small
    if(!final)images[name+'-top']=wide
    for(const [key,image] of Object.entries(images))report.screens[key+'.png']=await save(key+'.png',image)
  }
  assert.equal(report.frames.length,180)
  await save('checks.json',report)
  console.log(version,report.frames.length,'pairs',report.frames.filter(r=>r.changed).length,'adapted',Object.keys(report.screens).length,'screens')
})

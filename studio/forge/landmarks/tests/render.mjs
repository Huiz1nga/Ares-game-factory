import {launch,output,worlds,patterns} from './lab.mjs'
const engines=['story','workshop','idle','deck','merge','settle','tactics','circuit']
const save=await output('frames-'+Date.now())
function contact(pair,worlds,patterns){
  const out=make(1408,4*202)
  const checks=[]
  for(const [j,engine] of pair.entries())for(const [i,world] of worlds.entries())for(const add of [false,true]){
    const pattern=engine==='circuit'?'switch':patterns[i%3]
    const config={engine,world,pattern,feel:'flow',difficulty:'normal',seed:4317,target:5}
    const demo=makeDemo(config),tick=Math.floor(demo.frames*.73)
    const layer=worldLayer(config),real=games[engine](config)
    const scene=add?real:decorate(games[engine])(config)
    for(let t=0;t<tick;t++)scene.step(1/60,demo.keys(t))
    const g=make()
    if(add){
      if(!layer.drawScene(g,scene,tick/60))throw Error('Background missing '+engine)
    }else scene.draw(g)
    out.drawImage(g.canvas,(j*2+Number(add))*352,i*202,352,198)
    checks.push([engine,world,pattern,tick,add,demo.metric(scene.snapshot())])
  }
  return {checks,photo:out.canvas.toDataURL('image/jpeg',.96).split(',')[1]}
}
await launch(async({version,invoke,sources})=>{
 const shots=[]
 for(let i=0;i<engines.length;i+=2){
  const group=engines.slice(i,i+2)
  const {checks,photo}=await invoke(contact,group,worlds,patterns)
  const file=group.join('-')+'.jpg'
  shots.push({file,checks,sha256:await save(file,photo)})
  console.log(file)
 }
 await save('frames.json',{version,worlds,patterns,sources,shots})
})

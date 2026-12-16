import {launch,output} from './browser.mjs'
import {makeDriver} from './replay.mjs'
import {createScene} from '../index.mjs'
const save=await output('art-'+Date.now())
const rows=['ink','alpine','dusk','neon']
const patterns=['sweep','switch','pulse']
const gallery=async (configs)=>{
  const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}).getContext('2d')
  const g=canvas(960,540),sheet=canvas(3*352,4*198)
  const big=[]
  for(const [i,{cfg,keys}] of configs.entries()){
    const scene=createScene(cfg)
    for(const input of keys)scene.step(1/60,input)
    const before=JSON.stringify(scene.snapshot())
    scene.draw(g)
    if(JSON.stringify(scene.snapshot())!==before)throw Error('drawing modified scene')
    sheet.drawImage(g.canvas,i%3*352,Math.floor(i/3)*198,352,198)
    if([0,4,8,9].includes(i))big.push({name:cfg.world+'-'+cfg.pattern,b64:g.canvas.toDataURL().split(',')[1]})
  }
  return {small:sheet.canvas.toDataURL().split(',')[1],big}
}
await launch(async({invoke,version,errors,outside,sources})=>{
 const photos=[],views=[]
 for(const stage of ['opening','built']){
   const configs=[]
   for(const world of rows)for(const pattern of patterns){
     const cfg={engine:'construct',seed:2398,world,pattern,feel:'flow',difficulty:'normal',target:5}
     const scene=createScene(cfg),driver=makeDriver(cfg),keys=[]
     if(stage==='built')for(let i=0;i<600;i++){
       const snap=scene.snapshot()
       if(snap.ready.length&&snap.age>=8)break
       const input=driver(snap,i)
       keys.push(input);scene.step(1/60,input)
     }
     configs.push({cfg,keys})
     views.push({cfg,stage,steps:keys.length,snapshot:scene.snapshot()})
   }
   const {small,big}=await invoke(gallery,configs)
   for(const {name,b64} of [{name:'all',b64:small},...big]){
     const file=stage+'-'+name+'.png'
     photos.push({name:file,sha256:await save(file,b64)})
   }
 }
 await save('look.json',{version,sources,errors,outside,views,photos})
})

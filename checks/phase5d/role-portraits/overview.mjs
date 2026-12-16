import {launch,output} from './lab.mjs'
import {rows,modes,cross} from './spec.mjs'
const save=await output('overview-'+Date.now())
function overview(configs,variants){
  const g=make(4*308,configs.length*2*177,true)
  const trace=[]
  for(const [i,cfg] of configs.entries()){
    const game=games[cfg.engine],demo=makeDemo(cfg),tick=Math.floor(demo.frames*.58)
    let state
    for(const [n,[id,meta]] of variants.entries()){
      const scene=decorate(game)({...cfg,...meta})
      for(let t=0;t<tick;t++)scene.step(1/60,demo.keys(t))
      const p=make()
      scene.draw(p)
      const s=JSON.stringify(scene.snapshot())
      if(state&&state!==s)throw Error('different public state '+cfg.engine)
      state=s
      g.drawImage(p.canvas,n%4*308,(i*2+(n>=4))*177,308,173)
    }
    trace.push({cfg,tick})
  }
  return {trace,photo:g.canvas.toDataURL('image/jpeg',.95).split(',')[1]}
}
await launch(async({version,invoke,sources})=>{
 const reports=[]
 for(let i=0;i<rows.length;i+=3){
   const {trace,photo}=await invoke(overview,rows.slice(i,i+3),cross.map(id=>[id,modes[id]]))
   const file='overview-'+i/3+'.jpg'
   reports.push({file,trace,sha256:await save(file,photo)})
   console.log(file)
 }
 await save('overview.json',{version,sources,reports,cross,modes})
})

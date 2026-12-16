import {launch,output} from './browser.mjs'
import {engines,patterns,config} from './scenes.mjs'
const save=await output('initial')
await launch(async({version,invoke,sources})=>{
 const scenes=[]
 for(const look of ['mono','deep'])for(let row=0;row<3;row++){
   const configs=engines.slice(row*3,row*3+3).flatMap(engine=>patterns.map(p=>config(engine,p,look)))
   const {art,rows}=await invoke(configs=>{
    const g=document.createElement('canvas').getContext('2d')
    g.canvas.width=1440;g.canvas.height=810
    const rows=[]
    for(const [i,c] of configs.entries()){
      const ctx=document.createElement('canvas').getContext('2d')
      ctx.canvas.width=960;ctx.canvas.height=540
      const scene=standard(games[c.engine])(c)
      for(let t=0;t<42;t++)scene.step(1/60,{up:c.engine==='traverse'})
      scene.draw(ctx)
      rows.push({c,hint:scene.snapshot().hint})
      g.drawImage(ctx.canvas,(i%3)*480,Math.floor(i/3)*270,480,270)
    }
    return {art:g.canvas.toDataURL('image/webp',.96).split(',')[1],rows}
   },configs)
   await save(look+'-'+row+'.webp',art)
   scenes.push(...rows)
 }
 await save('results.json',{version,sources,scenes})
})

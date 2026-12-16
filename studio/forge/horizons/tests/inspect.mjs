import {launch,output} from './browser.mjs'
await launch(async({js,invoke})=>{
 const save=await output('review')
 await js('window.vary=(c,l)=>alt(c)||places(c,l)')
 for(const engine of ['story','traverse','quest'])for(const world of ['ink','alpine','dusk','neon']){
  const bytes=await invoke((engine,world)=>{
    const o=document.createElement('canvas')
    o.width=960;o.height=540
    const c={engine,world,feel:'flow',pattern:'switch',target:5,seed:1291,difficulty:'normal'}
    const scene=preview(games[engine])(c)
    for(let t=0;t<199;t++)scene.step(1/60,engine==='quest'?{right:true,action:t===1||t===92}:engine==='traverse'?{up:true,left:t>85&&t<103}:{right:t===43})
    scene.draw(o.getContext('2d'))
    return o.toDataURL('image/webp',.95).split(',')[1]
  },engine,world)
  await save(engine+'-'+world+'.webp',bytes)
 }
},true)

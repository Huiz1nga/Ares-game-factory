import {launch,output} from './browser.mjs'
const save=await output('scan')
const engines=["story","quest","traverse","collect","dispatch","deduce","construct","expedition","idle","settle","deck","workshop","merge","tactics","logic","circuit","aim","duel","stealth","sport","pulse","survive","jump","fly","drive"]
await launch(async({invoke,version,sources,errors,outside})=>{
 const rows=[]
 for(let i=0;i<engines.length;i+=5){
  const {data,mode}=await invoke(names=>{
    const out=document.createElement('canvas')
    out.width=992;out.height=15*137
    const dst=out.getContext('2d'),mode=[]
    dst.fillStyle='#13202e';dst.fillRect(0,0,out.width,out.height)
    const base=document.createElement('canvas')
    base.width=960;base.height=540
    const ctx=base.getContext('2d',{willReadFrequently:true})
    dst.imageSmoothingQuality='high'
    const worlds=['ink','alpine','neon','dusk']
    for(const e of names)for(const p of ['sweep','switch','pulse']){
      const r={engine:e,pattern:p,y:mode.length*137}
      for(const [j,w] of worlds.entries()){
        const c={engine:e,pattern:p,world:w,seed:703,feel:'flow',target:5,difficulty:'normal',look:'clean'}
        const scene=standard(games[e])(c)
        for(let t=0;t<56;t++)scene.step(1/60,{up:e==='traverse'||e==='fly'&&t<10,right:e==='quest'||e==='jump'||t===2,action:e==='jump'&&t<20})
        scene.draw(ctx)
        const s=scene.snapshot()
        dst.drawImage(base,j*248,r.y,240,135)
        r[w]=[s.status,s.score]
      }
      mode.push(r)
    }
    return {data:out.toDataURL('image/webp',.95).split(',')[1],mode}
  },engines.slice(i,i+5))
  const file='group-'+(1+i/5)+'.webp'
  rows.push({file,hash:await save(file,data),mode})
  console.log(file)
 }
 await save('records.json',{version,sources,rows,errors,outside})
})

import {launch,worlds,patterns,games,output} from './lab.mjs'
const save=await output('baseline')
function sheet(engine,worlds,patterns){
  const out=make(352*3,198*4)
  worlds.forEach((world,i)=>patterns.forEach((pattern,j)=>{
    const g=make(),scene=games[engine]({engine,world,pattern,seed:42,difficulty:'normal',feel:'flow',target:5})
    for(let k=0;k<[0,44,84][j];k++){
      const input=engine==='sport'?{action:k<42,right:k<12}:engine==='drive'?{right:k<5}:{right:k<22}
      scene.step(1/60,input)
    }
    scene.draw(g)
    out.drawImage(g.canvas,j*352,i*198,352,198)
  }))
  return png(out)
}
await launch(async({version,invoke,sources})=>{
 const shots={}
 for(const e of games){
   shots[e]=await save(e+'.png',await invoke(sheet,e,worlds,patterns))
 }
 await save('summary.json',{version,shots,sources,worlds,patterns,ticks:[0,44,84]})
 console.log(version,Object.keys(shots))
},{base:true})

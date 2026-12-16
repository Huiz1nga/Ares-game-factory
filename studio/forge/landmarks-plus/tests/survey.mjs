import {launch,worlds,patterns,games,output} from './lab.mjs'
const save=await output('survey-'+Date.now())
const looks=[null,'paper','pixel','noir']
function sheet(rows,worlds,looks,width){
  const h=width*9/16
  const out=make(width*4,(h+3)*rows.length)
  const traces=[]
  rows.forEach(([engine,pattern,look],i)=>{
    const base={engine,pattern,feel:'flow',difficulty:'normal',seed:2804,target:5}
    const input=makeDemo(base),tick=Math.floor(input.frames*.51)
    const tape=Array.from({length:tick},(_,t)=>input.keys(t))
    const results=[]
    worlds.forEach((world,j)=>{
      const config={...base,world,look:looks[look]}
      const scene=decorate(games[engine],'legacy')(config)
      for(const keys of tape)scene.step(1/60,keys)
      const g=make()
      scene.draw(g)
      const s=scene.snapshot()
      results.push([s.status,s.score,input.metric(s)])
      out.drawImage(g.canvas,j*width,i*(h+3),width,h)
    })
    traces.push({engine,pattern,look:looks[look],tick,results})
  })
  return {traces,photo:out.canvas.toDataURL('image/jpeg',.93).split(',')[1]}
}
await launch(async({version,invoke,sources})=>{
 const shots=[]
 for(let i=0;i<games.length;i+=3){
   const group=games.slice(i,i+3)
   const rows=group.flatMap(e=>patterns.map(p=>[e,p,0]))
   const more=group.map((e,k)=>[e,patterns[k],k+1])
   const {photo,traces}=await invoke(sheet,[...rows,...more],worlds,looks,240)
   const file='review-'+i/3+'.jpg'
   shots.push({file,sha256:await save(file,photo),traces})
   console.log(file,group)
 }
 await save('survey.json',{version,worlds,patterns,sources,shots})
},{base:true})

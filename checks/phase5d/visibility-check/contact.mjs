// Control for resampling differences in the old multi-panel PNGs. Render
// directly at the original destination offsets and compare each crop in place.
import {launch,hash,output} from './lab.mjs'
import {retained,modes,rows} from './spec.mjs'
import {readFile} from 'node:fs/promises'
const save=await output('contacts-'+Date.now())
async function read(cfg,options,bytes){
  const image=document.createElement('img')
  image.src='data:image/png;base64,'+bytes;await image.decode()
  const old=make(image.naturalWidth,image.naturalHeight,true)
  const now=make(image.naturalWidth,image.naturalHeight,true)
  const large=make(960,540,true)
  old.drawImage(image,0,0)
  const demo=makeDemo(cfg),n=Math.floor(demo.frames*.58)
  const full=decorate(games[cfg.engine]),before=decorate(full,false)
  const crops=[]
  for(const [j,[id,style]] of options.entries()){
    const y=j*202
    for(const [i,create] of [full,before,full].entries()){
      const x=i*352,s=create(i===0?cfg:{...cfg,...style})
      for(let t=0;t<n;t++)s.step(1/60,demo.keys(t))
      large.clearRect(0,0,960,540);s.draw(large)
      now.drawImage(large.canvas,x,y,352,198)
      const a=old.getImageData(x,y,352,198).data,b=now.getImageData(x,y,352,198).data
      let count=0,sum=0,peak=0
      for(let k=0;k<a.length;k+=4){
        const u=Math.abs(a[k]-b[k]),v=Math.abs(a[k+1]-b[k+1]),w=Math.abs(a[k+2]-b[k+2])
        if(u+v+w)count++
        peak=Math.max(peak,u,v,w);sum+=u+v+w
      }
      crops.push({id,column:i,count,peak,mean:sum/(3*352*198)})
    }
  }
  return {crops,png:now.canvas.toDataURL().split(',')[1]}
}
await launch(async({version,sources,errors,outside,invoke})=>{
 const data=[]
 for(const cfg of rows.filter(c=>retained[c.engine])){
   const file=cfg.engine+'-trial.png'
   const bytes=await readFile(new URL('../role-portraits/evidence/'+file,import.meta.url))
   const {crops,png}=await invoke(read,cfg,retained[cfg.engine].map(k=>[k,modes[k]]),bytes.toString('base64'))
   const previous=hash(bytes),current=hash(Buffer.from(png,'base64'))
   data.push({file,crops,previous,current})
   console.log(file,previous===current,crops.reduce((s,p)=>s+p.count,0))
 }
 await save('contact.json',{version,cpu:process.argv.includes('--cpu'),sources,data,errors,outside})
})

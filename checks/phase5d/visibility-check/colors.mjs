// Localized evidence from visible PNG pixels, not an estimate from the entire
// frame. Windows marked by inspection are only for these four example images.
import {launch,output,hash} from './lab.mjs'
import {readFile} from 'node:fs/promises'
const save=await output('colors-'+Date.now())
const points={
  merge:[['苹果',103,45,9],['蓝莓',215,45,9]],
  circuit:[['太阳',66,51,12],['月亮',66,142,12]],
  logic:[['双箭头',172,77,11],['叉号',172,131,11]],
  tactics:[['红色区域',106,77,12],['青色落点',176,77,6]]
}
async function measure(options,bytes){
  const img=new Image()
  img.src='data:image/png;base64,'+bytes
  await img.decode()
  const ctx=make(1056,198,true)
  ctx.drawImage(img,0,0)
  const raw=ctx.getImageData(0,0,1056,198).data
  const swatches=options.map(([name,x,y,r])=>{
    const totals=[[0,0,0],[0,0,0],[0,0,0]]
    let n=0
    for(let v=y-r;v<=y+r;v++)for(let u=x-r;u<=x+r;u++){
      if((u-x)**2+(v-y)**2>r*r)continue
      const k=4*(v*1056+u)
      const d=raw.subarray(k,k+3)
      if(Math.max(...d)-Math.min(...d)<60)continue
      n++
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)totals[i][j]+=raw[k+4*352*i+j]
    }
    if(!n)throw Error('No vivid pixels at '+name)
    const means=totals.map(a=>a.map(v=>Math.round(v/n)))
    return {name,x,y,r,n,means}
  })
  // Euclidean distance after removing each mean RGB triplet's neutral component.
  // Descriptive 8-bit channel units; not CIE or a human recognition score.
  const gap=swatches[0].means.map((a,i)=>{
    const d=a.map((v,k)=>v-swatches[1].means[i][k]),avg=(d[0]+d[1]+d[2])/3
    return Math.round(Math.hypot(...d.map(v=>v-avg))*10)/10
  })
  return {swatches,gap}
}
await launch(async({version,errors,outside,invoke})=>{
 const groups={}
 for(const [id,options] of Object.entries(points)){
   const name=id+'-mono.png'
   const bytes=await readFile(new URL('./evidence/'+name,import.meta.url))
   const result=await invoke(measure,options,bytes.toString('base64'))
   groups[id]={name,sha256:hash(bytes),...result}
   console.log(id,JSON.stringify(result))
 }
 await save('colors.json',{groups,version,errors,outside})
})

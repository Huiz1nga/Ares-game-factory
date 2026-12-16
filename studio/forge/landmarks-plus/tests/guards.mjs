// Exercise the adapter contract without touching any current game instance.
import assert from 'node:assert/strict'
import {launch,output,worlds} from './lab.mjs'
const save=await output('guards-'+Date.now())
function inspect(worlds){
  const guards=[],wrapped=[]
  const set=make(960,540,true),blank=new OffscreenCanvas(960,540)
  const cache=new OffscreenCanvas(1540,415)
  const target=make(960,540,true)
  const shot=make(4*352,198)
  function pixels(ctx){return new Uint32Array(ctx.getImageData(0,0,960,540).data.buffer)}
  function differences(a,b){let n=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])n++;return n}
  for(const [i,world] of worlds.entries()){
    const config={engine:'quest',world,pattern:'switch',target:7}
    const layer=worldLayer(config)
    const plate=new OffscreenCanvas(1540,415)
    const bg=plate.getContext('2d',{willReadFrequently:true})
    layer.draw(bg)
    // Move a synthetic tile through the wrap and paint a foreground rectangle
    // across its seam. Compare against independently placed transparent plates.
    for(const dx of [0,-579,-580,-581,-1060,-1539,-1540]){
      for(const c of [set,target]){c.fillStyle='#112233';c.fillRect(0,0,960,540)}
      const mark=c=>{c.fillStyle='#4fce9a';c.fillRect(382,180,219,46)}
      const scene={draw(c){
        for(let x=dx;x<960;x+=1540)c.drawImage(cache,x,0)
        mark(c)
      }}
      for(let x=dx;x<960;x+=1540)set.drawImage(plate,x,0)
      mark(set)
      const ok=layer.drawScene(target,scene)
      wrapped.push({world,x:dx,ok,different:differences(pixels(set),pixels(target))})
      if(dx===-1060)shot.drawImage(target.canvas,i*352,0,352,198)
    }
    for(const [reason,commands] of [
      ['no-cache',[]],['wrong-size',[[blank,0,0]]],
      ['wrong-origin',[[cache,1,0]]],['wrong-y',[[cache,0,6]]],
      ['resized',[[cache,0,0,960,415]]],['not-first',[[blank,0,0],[cache,0,0]]]
    ]){
      const scene={draw(c){for(const args of commands)c.drawImage(...args)}}
      const a=pixels(target)
      const ok=layer.drawScene(target,scene)
      guards.push({world,reason,ok,different:differences(a,pixels(target))})
    }
    // The second image must be the very same cache moved by its width.
    for(const [reason,image,x] of [['other-image',new OffscreenCanvas(1540,415),480],['wrong-shift',cache,479]]){
      target.fillStyle='#171717';target.fillRect(0,0,960,540)
      const scene={draw(c){c.drawImage(cache,-1060,0);c.drawImage(image,x,0)}}
      const ok=layer.drawScene(target,scene)
      const right=target.getImageData(481,0,479,540)
      const different=new Uint32Array(right.data.buffer).reduce((a,v)=>a+(v!==0xff171717),0)
      guards.push({world,reason,ok:!ok,different})
    }
  }
  return {guards,wrapped,photo:shot.canvas.toDataURL('image/png').split(',')[1]}
}
await launch(async({version,invoke,sources})=>{
  const {guards,wrapped,photo}=await invoke(inspect,worlds)
  const sha256=await save('wrap.png',photo)
  await save('guards.json',{version,sources,guards,wrapped,sha256})
  assert.deepEqual(guards.filter(t=>t.ok||t.different),[])
  assert.deepEqual(wrapped.filter(t=>!t.ok||t.different),[])
  console.log('safe skips',guards.length,'tile offsets',wrapped.length)
})

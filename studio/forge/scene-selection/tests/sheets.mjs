import {launch,output} from './browser.mjs'
import assert from 'node:assert/strict'
const save=await output('sheets')
await launch(async({call,invoke,js,errors})=>{
  await call('Page.navigate',{url:new URL('../index.html',import.meta.url).href})
  for(let n=0;n<100&&!await js('!!document.querySelector("#mount canvas")');n++)await new Promise(r=>setTimeout(r,60))
  assert.deepEqual(errors,[])
  for(const [engine,ticks,look] of [['quest',0,''],['quest',112,''],['story',54,''],['quest',61,'mono'],['story',54,'mono']]){
    const img=await invoke((engine,ticks,look)=>{
      const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
      const page=canvas(1024,1152),g=page.getContext('2d')
      g.imageSmoothingQuality='high'
      const frame=canvas(960,540),ctx=frame.getContext('2d',{alpha:false})
      for(const [i,world] of ['ink','alpine','dusk','neon'].entries()){
        const c={...config(),engine,world,look}
        for(let j=0;j<2;j++){
          const scene=decorate(games[engine],true,j?selectScene(c):null)(c)
          for(let t=0;t<ticks;t++)scene.step(1/60,{action:t===0||engine==='quest'&&t===47,right:t>2})
          scene.draw(ctx)
          g.drawImage(frame,j*512,i*288,512,288)
        }
      }
      return page.toDataURL('image/webp',.97).split(',')[1]
    },engine,ticks,look)
    await save(engine+'-'+ticks+look+'.webp',img)
  }
})

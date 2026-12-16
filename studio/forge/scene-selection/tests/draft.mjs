import {launch,output} from './browser.mjs'
import {readFile} from 'node:fs/promises'
const save=await output('draft')
async function embed(rel){
  let raw=await readFile(new URL(rel,import.meta.url),'utf8')
  if(rel.endsWith('finish.mjs'))raw=raw.replace('const vista=placesFor(core,layered)','const vista=window.choose(config) || placesFor(core,layered)')
  return 'data:text/javascript;base64,'+Buffer.from(raw).toString('base64')
}
await launch(async({js,invoke})=>{
  await js(`(async()=>{
    window.choose=(await import("${await embed('../index.mjs')}")).selectScene
    window.games={quest:(await import("${await embed('../../../../production/forge/quest/index.mjs')}")).createScene,
    story:(await import("${await embed('../../../../production/forge/story/index.mjs')}")).createScene}
    window.decorate=(await import("${await embed('../../finish.mjs')}")).decorate
  })()`)
  const image=await invoke(()=>{
    const el=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
    const page=el(1280,720),g=page.getContext('2d')
    const views=['quest','story']
    views.forEach((engine,j)=>['ink','alpine','dusk','neon'].forEach((world,i)=>{
      const config={engine,world,seed:734,target:5,difficulty:'normal',feel:'flow',pattern:'sweep'}
      const scene=decorate(games[engine])(config),image=el(960,540)
      const ctx=image.getContext('2d')
      for(let t=0;t<61;t++)scene.step(1/60,{action:t===0||engine==='quest'&&t===47,right:t>2})
      scene.draw(ctx);g.drawImage(image,640*j,i*180,320,180)
      const mono=decorate(games[engine])({...config,look:'mono'})
      for(let t=0;t<61;t++)mono.step(1/60,{action:t===0||engine==='quest'&&t===47,right:t>2})
      mono.draw(ctx);g.drawImage(image,640*j+320,i*180,320,180)
    }))
    return page.toDataURL('image/webp',.96).split(',')[1]
  })
  await save('scope.webp',image)
})

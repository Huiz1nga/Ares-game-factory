// 从工作台原组件逐步重放至各路终点。边注仅放在画布外。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {base,read,digest,hash,expand,bits} from './choreography.mjs'
import {clips} from './manifest.mjs'
import {isolated} from './browser.mjs'
import {art} from './art.mjs'
import {reference} from './compare.mjs'
const rows=read('./choices.json'),origins=read('./origins.json')
await isolated(async({evaluate})=>{
  await evaluate(()=>{
    const sheet=document.createElement('canvas')
    sheet.width=896;sheet.height=894
    const ctx=sheet.getContext('2d')
    ctx.fillStyle='#0d262c';ctx.fillRect(0,0,sheet.width,sheet.height)
    ctx.imageSmoothingQuality='high'
    window.endpoints=async ({source,config,paths,labels,i,bits,art})=>{
      const {decorate}=await import(art)
      const {createScene}=await import('data:text/javascript;base64,'+source)
      const result=[]
      for(const [col,path] of paths.entries()){
        const game=decorate(createScene,true)(config)
        for(const m of path)game.step(1/60,Object.fromEntries(bits.map((k,j)=>[k,!!(m&(1<<j))])))
        result.push(game.snapshot())
        const plane=document.createElement('canvas')
        plane.width=960;plane.height=540
        game.draw(plane.getContext('2d',{alpha:false}))
        const x=12+440*col,y=298*i
        ctx.fillStyle=col?'#9de4dd':'#ffda94'
        ctx.font='bold 18px "Microsoft YaHei",sans-serif'
        ctx.fillText(labels[col]+'  ·  T'+path.length,x+2,y+29)
        ctx.drawImage(plane,x,y+41,432,243)
      }
      return result
    }
    window.image=()=>sheet.toDataURL('image/jpeg',.87).split(',')[1]
  })
  for(const [i,c] of clips.entries()){
    const q=rows[i],origin=origins[i].component
    const bytes=readFileSync(base('../../../'+origin.path))
    assert.equal(hash(bytes),origin.sha256)
    const paths=[q.afterRuns,q.alternateRuns].map(r=>expand(q.beforeRuns.concat(r)))
    const result=s=>'coins'in s?s.coins+' 币 / 余 '+s.goods+' 块':'fuel'in s?s.score+' 盏 / 余油 '+Math.ceil(s.fuel):s.hp+' 心 / 提速 '+s.wind
    const labels=['#'+c.id.slice(5)+' '+c.main+' · '+result(q.after),c.other+' · '+result(q.alternate)]
    const states=await evaluate(p=>window.endpoints(p),{source:bytes.toString('base64'),config:c.config,paths,labels,i,bits,art})
    const check=await reference(c,q)
    check('main',states[0]);check('other',states[1])
  }
  const sheet=Buffer.from(await evaluate(()=>window.image()),'base64')
  if(process.argv.includes('--record'))writeFileSync(base('./contrast.jpg'),sheet)
  else assert.ok(sheet.equals(readFileSync(base('./contrast.jpg'))))
  console.log('两路共',clips.length*2,'个终点与原生状态一致')
})

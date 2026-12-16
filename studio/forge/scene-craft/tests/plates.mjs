import {launch,output} from './browser.mjs'
import assert from 'node:assert/strict'
const save=await output('plates')
const comparisons=[]
await launch(async({invoke,version,sources,outside,errors})=>{
 for(const [index,engine] of ['story','quest','collect','expedition'].entries()){
  const cases=['ink','alpine','dusk','neon'].map((world,j)=>({engine,world,seed:703,feel:'flow',target:5,difficulty:'normal',
    pattern:engine==='collect'?'sweep':['switch','sweep','pulse','switch'][j],look:process.argv.includes('--styles')?['paper','noir','mono','deep'][j]:'clean'}))
  const result=await invoke(cs=>{
    const surface=(w=960,h=540)=>{
      const q=document.createElement('canvas')
      q.width=w;q.height=h;return q.getContext('2d')
    }
    const t=surface(1456,1656)
    t.fillStyle='#191f29';t.fillRect(0,0,1456,1656)
    t.imageSmoothingQuality='high'
    const rows=[]
    for(const [j,c] of cs.entries()){
      const a=standard(games[c.engine])(c),b=variant(games[c.engine])(c)
      for(let i=0;i<54;i++){
        const input={left:i===3,down:c.engine==='expedition'&&i<29}
        a.step(1/60,input);b.step(1/60,input)
      }
      for(const [k,game] of [a,b].entries()){
        const g=surface()
        game.draw(g)
        t.drawImage(g.canvas,k*736,j*414,720,405)
      }
      const s=a.snapshot()
      rows.push({c,text:s.hint,mode:s.phase,same:JSON.stringify(s)===JSON.stringify(b.snapshot())})
    }
    return {img:t.canvas.toDataURL('image/webp',.96).split(',')[1],rows}
  },cases)
  assert.ok(result.rows.every(r=>r.same))
  comparisons.push({engine,rows:result.rows,hash:await save(engine+'.webp',result.img)})
 }
 await save('records.json',{version,sources,comparisons,outside,errors})
},true)

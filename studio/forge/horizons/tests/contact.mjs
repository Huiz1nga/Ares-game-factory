import {launch,output} from './browser.mjs'
import assert from 'node:assert/strict'
await launch(async({version,invoke,js,errors,sources})=>{
 const save=await output('contact')
 const records=[]
 await js("window.vary=(c,l)=>l===true?alt(c)||places(c,l):places(c,l)")
 for(const look of [null,'deep']){
  const {rows,bytes}=await invoke(look=>{
    const grid=document.createElement('canvas');grid.width=4*384;grid.height=216*6
    const g=grid.getContext('2d'),rows=[]
    const surface=()=>{const x=document.createElement('canvas');x.width=960;x.height=540;return x}
    let j=0
    for(const engine of ['story','quest','traverse'])for(const t of [0,130]){
     let i=0
     for(const world of ['ink','alpine','dusk','neon']){
      const c={engine,pattern:'sweep',seed:7945,feel:'flow',difficulty:'normal',world,target:5,look}
      const a=standard(games[engine])(c),b=preview(games[engine])(c)
      for(let k=0;k<t;k++){
        const input=engine==='traverse'?{up:true}:engine==='story'?{right:k===60}:{action:k===3||k===85,right:k>4}
        a.step(1/60,input);b.step(1/60,input)
      }
      const old=surface(),source=surface()
      a.draw(old.getContext('2d'));b.draw(source.getContext('2d'))
      const equal=old.toDataURL()===source.toDataURL()
      const s=a.snapshot()
      rows.push({engine,world,t,look,phase:s.phase,score:s.score,description:alt(c)?.summary,equal})
      g.drawImage(source,i++*384,j*216,384,216)
     }
     j++
    }
    return {rows,bytes:grid.toDataURL('image/webp',.94).split(',')[1]}
  },look)
  records.push(...rows)
  await save((look||'plain')+'.webp',bytes)
 }
 await save('records.json',{version,errors,sources,records})
 console.log(records.length,'draws, unchanged:',records.filter(r=>r.equal).length)
 assert.deepEqual(errors,[])
},true)

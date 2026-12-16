// One draw per file. Retain both the unrestricted trial and the trial with a playable feature in each slot.
import {randomInt,randomBytes,createHash} from 'node:crypto'
import {writeFile} from 'node:fs/promises'
import {games} from '../library/database.mjs'
const path=process.argv[2]
if(!path)throw Error('Provide a new JSON file path for an independent draw')
const slots=[['play',['grid','route','garden']],['art',['neon','ink','mint']],['feel',['brisk','strict']]]
const pick=(pool)=>{const index=randomInt(pool.length);return {pool:pool.length,index,hash:createHash('sha256').update(JSON.stringify(pool.map(g=>g.id))).digest('hex'),game:pool[index]}}
const trial=guided=>{
 const chosen=[]
 for(const [kind,tags] of slots){
  const allowed=m=>m.kind===kind&&tags.includes(m.tag)
  const pool=games.filter(g=>!chosen.some(c=>c.id===g.id)&&(!guided||g.moments.some(allowed)))
  const {game,...draw}=pick(pool)
  const moments=game.moments.filter(allowed)
  const moment=moments.length?moments[randomInt(moments.length)]:null
  chosen.push({...draw,id:game.id,title:game.title,kind,tag:moment?.tag||null,momentId:moment?.id||null,label:moment?.label||null})
 }
 return chosen
}
const record={synthetic:true,at:new Date().toISOString(),id:randomBytes(6).toString('hex'),size:games.length,slots,all:trial(false),guided:trial(true)}
await writeFile(path,JSON.stringify(record,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify([record.all,record.guided].map(a=>a.map(({title,pool,kind,tag,label})=>({title,pool,kind,tag,label})))))

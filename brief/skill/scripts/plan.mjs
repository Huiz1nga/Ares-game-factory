import {conceptFor,intentWeight,ideaGaps} from './fit.mjs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {read} from './content.mjs'
import assert from 'node:assert/strict'
const db=read(fileURLToPath(new URL('../references/catalog.json',import.meta.url))).games
const aliases={'sailing.windward':'sim.windward','expedition.deep_rift':'explore.deep_rift','builder.helios_colony':'sim.helios_colony'}
export function resolveId(id){
  const target=Object.hasOwn(aliases,id)?aliases[id]:id
  const row=db.find(g=>g.templateId===target||g.slug===target)
  assert(row,'No shipped template for '+id)
  return row
}
export function match(text){
  const q=text.normalize('NFKC').toLowerCase().trim().replace(/(?:不要|不是|不做|不用|无需|不想做)\s*(?:回合制战棋|战棋|srpg|fps|rpg|第一人称|赛车|塔防|滑雪|奶茶)/g,'')
  // An unsupported core verb takes precedence over e.g. a town mentioned as scenery.
  if(conceptFor(q)||/侦探|破案|贪吃蛇|回合对战|横版闯关|战棋|走格子|格子战术|\b(?:srpg|rpg|fps)\b|角色扮演|第一人称|横版格斗|平台跳跃|密室逃脱|文字冒险|种田模拟/.test(q))return []
  return db.map(g=>{
    const hits=[...new Set([g.slug,g.name.split(' · ')[0],...g.keywords].map(t=>t.toLowerCase()))].filter(k=>k&&q.includes(k))
    const named=[g.slug,g.name.split(' · ')[0]].some(k=>q.includes(k.toLowerCase()))
    const score=named?100:g.slug==='desk-gp'&&/课桌|书桌|四驱|玩具车/.test(q)?20:intentWeight(q,g.slug,g.keywords)
    return {templateId:g.templateId,slug:g.slug,hook:g.hook,hits,score,gaps:ideaGaps(q,g.slug)}
  }).filter(g=>g.score>0).sort((a,b)=>b.score-a.score).slice(0,3)
}
export function validate(id,patch){
  const t=resolveId(id)
  assert(patch&&typeof patch==='object'&&!Array.isArray(patch),'Expected a JSON object')
  const restart=[]
  for(const [key,value] of Object.entries(patch)){
    const p=t.params.find(x=>x.key===key)
    assert(p,'Unsupported field '+key)
    if(p.type==='bool')assert.equal(typeof value,'boolean',key)
    else if(p.type==='enum')assert(p.values?.includes(value),'Invalid option '+key)
    else{
      assert(p.type==='float'&&Number.isFinite(value)&&value>=p.min&&value<=p.max,'Invalid range '+key)
      if(p.step&&value!==p.default&&value!==p.max){const n=(value-p.min)/p.step;assert(Math.abs(n-Math.round(n))<1e-6,'Step mismatch '+key)}
    }
    if(p.applyMode==='restart')restart.push(key)
  }
  return {templateId:t.templateId,slug:t.slug,patch,restart}
}
// Same v1 draft format as the host's shareSnapshot. Only expose public values.
export function preview(id,patch,title){
 const row=resolveId(id)
 const {slug,restart}=validate(id,patch)
 const values={...Object.fromEntries(row.params.map(p=>[p.key,p.default])),...patch}
 const draft={v:1,slug,releaseId:null,version:1,draft:true,title:(title||row.name.split(' · ')[0]+' · 试玩改版').trim().slice(0,64),creatorName:'造场技能样例',creatorHandle:'@zaochang_skill',presetQuery:'',values}
 const token=Buffer.from(JSON.stringify(draft),'utf8').toString('base64url')
 assert(token.length<=6000,'Oversized snapshot')
 return {url:'https://zaochang-arcade.alonessares.workers.dev/app/feed/'+slug+'?autoplay=1#s='+token,values,restart}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [cmd,value,file]=process.argv.slice(2)
 if(cmd==='brief'){
   assert(value,'brief IDEA')
   const candidates=match(value),concept=candidates.length||/战棋|\bsrpg\b/i.test(value)?undefined:conceptFor(value)
   console.log(JSON.stringify({request:value,route:candidates.length?'compare':'new',concept,needs:ideaGaps(value,''),candidates},null,2))
 }else if(cmd==='check'){
   assert.deepEqual(match('赛博朋克 2.5D 回合制战棋，三名伙伴守住小镇'),[])
   assert.deepEqual(match('第一人称 FPS 经营小镇'),[])
   assert.equal(match('不是战棋，建造小镇')[0]?.slug,'tide-town')
   assert.equal(conceptFor('让灯塔的光指引渔船靠岸')?.genre,'灯光引航')
   assert.deepEqual(match('让灯塔的光指引渔船靠岸'),[])
   assert.equal(match('路边盖塔，守住十波')[0]?.slug,'galaxy-defense')
   assert(match('路边盖塔，守住十波')[0].gaps.some(v=>v.includes('波数')))
   assert.equal(match('不要推箱子，我想滑雪')[0]?.slug,'alpine-line')
   assert(!ideaGaps('和朋友轮流在一部手机上下棋','').some(v=>v.includes('联网')))
   assert.equal(new Set(db.map(g=>g.templateId)).size,db.length)
   for(const g of db){
     validate(g.slug,Object.fromEntries(g.params.map(p=>[p.key,p.default])))
     for(const v of g.variations)validate(g.templateId,v.patch)
     assert.throws(()=>validate(g.slug,{unknown:true}))
   }
   for(const k of Object.keys(aliases))assert.equal(resolveId(k).templateId,aliases[k])
   console.log('Checked defaults, variations, unknown fields and aliases across',db.length,'templates')
 }else if(cmd==='play'){
   assert(value&&file,'play TEMPLATE PATCH.json [TITLE]')
   console.log(JSON.stringify(preview(value,read(file),process.argv[5]),null,2))
 }else{
   assert(['find','describe','validate'].includes(cmd)&&value,'find IDEA | describe ID | validate ID PATCH.json | check')
   console.log(JSON.stringify(cmd==='find'?match(value):cmd==='describe'?resolveId(value):validate(value,read(file)),null,2))
 }
}

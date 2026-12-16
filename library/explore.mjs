import {matches,profile} from './facets.mjs'
import {games} from './database.mjs'
import {roman,simplified} from './words.mjs'
import {foldHan,titleAliases} from './title-aliases/index.mjs'
export {games,compile,stats} from './database.mjs'
const num=['','i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii','xiii','xiv','xv','xvi']
const digits='零一二三四五六七八九'
const clean=x=>foldHan(x).replace(/[™®©]/gu,'').normalize('NFKC').toLowerCase()
 .replace(/[\u3400-\u9fff]/g,c=>simplified[c]||c).replace(/萬/g,'万').replace(/40[,，]?000/g,'40k')
 .replace(/(?<![a-z])[ivx]+(?![a-z])/g,m=>num.includes(m)?String(num.indexOf(m)):m)
 .replace(/[一二三四五六七八九](?=代?$)/g,c=>digits.indexOf(c))
 .replace(/[^\p{L}\p{N}]/gu,'')
const feature=['cod-bo6','console-horizon-forbidden-west','F2','lore-no-mans-sky','west-cyberpunk-2077','B1','west-rdr-2','E2','SKY','GTA','BAL']
const modifiers=[['第一人称射击','fps'],['角色扮演','rpg'],['即时战略','rts'],['战棋','srpg'],['大型多人在线','mmo'],['第三人称射击','tps'],['赛车','竞速'],['模拟经营','经营'],['回合制','回合']]
const index=games.map((g,i)=>{
 const titles=[...new Set([g.title,g.en,...titleAliases(g)].map(clean).filter(Boolean))]
 const pins=(roman[g.id]||[]).map(clean)
 const series=clean(g.series)
 let tags=[g.genre,g.group,...profile(g).play,...profile(g).art,...g.stores,...g.platforms,...g.moments.filter(m=>!m.sourceTag).map(m=>m.label)].map(clean).join('|')
 for(const [cn,abbr] of modifiers)if(tags.includes(cn))tags+='|'+abbr
 const rank=feature.indexOf(g.id)
 return {g,titles,pins,series,tags,weight:rank>=0?180-rank:g.rank?150-g.rank*.5:g.origin==='guide'?60:g.origin==='edited'?45:0,i}
})
const direct=new Set(index.flatMap(row=>row.titles))
function score(row,q,whole){
 const {titles,pins,series,tags}=row
 if(titles.includes(q))return 1000
 if(pins.includes(q))return 965
 if(series===q)return 890
 if(titles.some(t=>t.startsWith(q)))return 850
 if(titles.some(t=>t.includes(q)))return 810
 if(series.includes(q))return 760
 if(q.length>3&&pins.some(p=>p.startsWith(q)))return 710
 if(('|'+tags+'|').includes('|'+q+'|'))return 570
 if(tags.includes(q))return 500
 if(whole&&q.length>=2&&row.g.summary?.includes(q))return 300
 return 0
}
function near(row,q){
 if(q.length<3||q.length>22||!/\p{Script=Han}/u.test(q))return 0
 for(const name of row.titles){
  if(name.length!==q.length||name.replace(/\D/g,'')!==q.replace(/\D/g,''))continue
  let d=0
  for(let i=0;i<q.length&&d<2;i++)if(q[i]!==name[i])d++
  if(d===1)return 670
 }
 return 0
}
export function search(query='',f={}){
 const raw=String(query||'').trim().normalize('NFKC').slice(0,160)
 const exact=direct.has(clean(raw))
 const year=exact?undefined:raw.match(/(?<!\d)((?:19[789]\d|20[012]\d))(?=年|版|$|\s)/)?.[1]
 let term=exact?raw:(year?raw.replace(/(?<!\d)(?:19[789]\d|20[012]\d)(?:年出的|年版|年|版)?/,' '):raw).replace(/端游|电脑版|初代|原版|赛道版/g,' ').trim()
 const q=clean(term)
 if(!q&&raw&&!year)return []
 const parts=term.replace(/([\p{Script=Han}])(?=[a-z])|([a-z])(?=\p{Script=Han})/giu,'$1$2 ').split(/[\s+·：:]+/).map(clean).filter(Boolean)
 const hits=[]
 for(const row of index){
  const {g,weight,i}=row
  if(year&&Number(g.year)!==Number(year))continue
  let s=q?score(row,q,true):1
  if(['cod','使命召唤','callofduty'].includes(q)){if(g.series!=='使命召唤')continue;s=1000}
  if(!s&&parts.length>1){
   let sum=0
   for(const p of parts){const v=score(row,p,false)||near(row,p);if(!v){sum=0;break}sum+=v}
   s=sum/parts.length
  }
  if(!s&&parts.length===1&&q.length>=4){
   for(const base of row.titles)if(base.length>=2&&base.length<=q.length-2&&q.startsWith(base)){
    if(score(row,q.slice(base.length),false)>=500){s=750;break}
   }
  }
  if(!s)s=near(row,q)
  if(s)hits.push([g,s,weight,i])
 }
 const confident=hits.some(h=>h[1]>=810)
 return hits.filter(h=>(!confident||h[1]!==670)&&matches(h[0],f)).sort((a,b)=>b[1]-a[1]||(f.scope==='chart'?a[0].rank-b[0].rank:0)||(f.series==='使命召唤'||['cod','使命召唤','callofduty'].includes(q)?(a[0].sequence||999)-(b[0].sequence||999)||b[0].year-a[0].year:f.series?b[0].year-a[0].year:0)||b[2]-a[2]||a[3]-b[3]).map(x=>x[0])
}

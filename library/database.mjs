import {extendOptions} from './transfer.mjs'
import {records,stats} from './live-catalog.mjs'
import {games as pilot,compileFor} from '../lab/reference.mjs'
import {compileWithCatalog} from '../fusion/core.mjs'
import {names} from '../fusion/rules.mjs'
export {stats}
const existing=new Map(pilot.map(g=>[g.id,g.moments]))
function key(s){
 let n=2166136261
 for(const c of s)n=Math.imul(n^c.codePointAt(0),16777619)
 return (n>>>0).toString(36)
}
// The source tags describe the original. Only explicit translations affect the prototype.
const translations={
 'west-cs-2':['strict','失手就结束这轮'], 'east-dota-2':['brisk','压缩每次决策的时间'],
 'steam-2694490':['long','一局追七个目标'], 'west-apex-legends':['brisk','加快移动节奏'],
 'steam-2868840':['route','把分支选择变成选航线'], 'steam-1030300':['ink','用墨线提取手绘轮廓'],
 'west-rainbow-six-siege':['strict','一次失误就重来'], 'steam-230410':['brisk','缩短决策间隔'],
 'steam-322170':['strict','失误立刻重来'], 'steam-105600':['grid','在格子上收集材料'],
 'steam-1973530':['ink','提取深色描边'], 'west-rdr-2':['dusk','提取夕照暖色'],
 'west-cyberpunk-2077':['neon','只借都市霓虹的配色']
}
function bridge(g){
 const s=g.title+' '+g.series
 if(translations[g.id])return translations[g.id]
 if(/极限竞速 地平线/.test(s))return ['route','把驾驶路线简化成岔路选择']
 if(/无人深空/.test(s))return ['calm','保留从容探索的节奏']
 if(/地平线 西之绝境/.test(s))return ['dusk','提取荒野的暖色暮光']
 if(/使命召唤/.test(s))return ['brisk','只取快速决策的节奏']
 if(/战锤/.test(s)&&/战棋|回合|格子/.test(g.genre+g.play.join('')))return ['grid','在方格上规划移动和收集']
 const art=g.art.join(' ')
 if(/霓虹|赛博朋克/.test(art))return ['neon','提取都市霓虹色']
 if(/水墨|墨线|黑白/.test(art))return ['ink','提取黑白墨线']
 if(/田园|薄荷/.test(art))return ['mint','提取田园的薄荷绿']
 if(/暮色|落日|夕阳/.test(art))return ['dusk','提取落日暖色']
 if(/快节奏/.test(g.play.join(' ')))return ['brisk','把节奏调得更快']
 return null
}
function enrich(g){
 const m=[...existing.get(g.id)||[]]
 const b=bridge(g)
 if(b&&!m.some(x=>x.tag===b[0])){
  const [tag,label]=b
  m.push({id:g.id+'-idea-'+tag,kind:/route|grid|garden/.test(tag)?'play':/neon|mint|ink|dusk/.test(tag)?'art':'feel',tag,label,description:'原创简化方案 · '+names[tag]+'。只在造场的网页原型里验证这一项。',adapted:true})
 }
 extendOptions(g,m)
 const ready=m.some(m=>m.tag!=='unsupported')
 for(const kind of ['play','art'])for(const label of new Set(g[kind])){
  if(!m.some(x=>x.kind===kind&&x.label===label))m.push({id:g.id+'-'+kind+'-'+key(label),kind,tag:'unsupported',label,description:'记录到设计单。此项仍需专门制作。',sourceTag:true})
 }
 const summary=g.summary||'玩法包括'+g.play.slice(0,3).join('、')+'。画面与题材可参考'+g.art.slice(0,3).join('、')+'。'
 return {...g,summary,question:g.question||'你最想借鉴哪一处？',moments:m,ready}
}
export const games=records.map(enrich)
export const compile=input=>compileFor(input,games,x=>compileWithCatalog(x,games))

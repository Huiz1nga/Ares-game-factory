// 先锁住与识别器无关的抽取方式。按应用分开语种，再读原始材料的局部上下文。
import {inventory,sha} from './inventory.mjs'
import {pathToFileURL} from 'node:url'
const cues=/按住|长按|松开|松手|连续按|连按|连点|蓄力|惯性|动量|转向|刹车|招架|弹反|格挡|闪避|精准躲避|节拍|拍点|按下|放开|时机|即时响应|响应迅速|按键|冲刺|抢拍|拨动|音符|打节奏|鼓点|\b(?:momentum|inertia|parry|parries|timing|timed|hold (?:the|a|down|your)|charge up|release (?:the|to|your)|mash|button|buttons|presses|dodge|double[- ]tap|tap|quickly press|responsiv\w*|beat|brake|notes|snappy|rhythm|instant response)\b/giu
const preferred=/长按|按住|松开|连续按|连按|连点|蓄力|惯性|动量|弹反|格挡|招架|节拍|按键|拍点|闪避|momentum|inertia|parr|timed|release|presses|hold|beat|rhythm|response/i
export function blind(){
  const pool=[]
  for(const {record:r,sources} of inventory('independent')){
    const found=[]
    for(const s of sources)for(const m of s.value.matchAll(cues)){
      found.push({s,at:m.index,size:m[0].length,focus:preferred.test(m[0])})
    }
    if(!found.length)continue
    const {s,at,size}=found.find(m=>m.focus)||found[0]
    const a=Math.max(0,at-40),b=Math.min(s.value.length,at+size+54)
    const key=sha('r18-context/'+r.steamId)
    pool.push({key,lang:s.lang,digest:s.digest,a,b,excerpt:s.value.slice(a,b)})
  }
  return pool.sort((a,b)=>a.key.localeCompare(b.key)).slice(0,96)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const batch=blind()
  console.log('独立片段数',batch.length)
  if(process.argv.includes('--read'))batch.forEach(({excerpt},i)=>console.log(i+1,excerpt.replace(/\n/g,' ')))
}

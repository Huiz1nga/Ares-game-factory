import {docks} from './loop.mjs'
import {cap} from './valley.mjs'
import {touch} from './controls.mjs'
export const el=id=>document.getElementById(id)
export const show=(id,yes)=>{const o=el(id);if(o.hidden===!!yes)o.hidden=!yes}
export const say=(id,value)=>{const o=el(id);if(o.textContent!==value)o.textContent=value}
const setWidth=(id,n)=>{const w=Math.round(n*100)+'%';if(el(id).style.width!==w)el(id).style.width=w}
const tag=el('way'),chevron=tag.querySelector('span'),label=tag.querySelector('strong')
const progress=el('energy').querySelector('i'),text=el('energy').querySelector('b')
const emphasis=el('prompt').firstElementChild
const bossBar=el('boss').querySelector('i')
const fireText=el('fire').querySelector('b')
const edge=el('edge')
const set=(o,s)=>{if(o.textContent!==s)o.textContent=s}
const place=(o,x,y)=>{o.style.left=Math.round(x)+'px';o.style.top=Math.round(y)+'px'}
const controls=[['guard','回潮','K'],['dash','折跃','空格']].map(([id,name,key])=>({id,name,key,button:el(id),tag:el(id).querySelector('b'),command:el('k'+id).lastChild}))
let until=0,weight=0,note=''
export function resetInfo(){until=0;weight=0;note='';edge.style.boxShadow='';el('flare').style.opacity=0}
export function shout(s,words,priority=0,duration=.92){
  if(s.time<until&&priority<weight)return
  until=s.time+duration;note=words;weight=priority
}
export function inform(s,e){
  if(e.type==='shatter')shout(s,'紫环击破',3,.9)
  if(e.type==='shift')shout(s,e.kind==='rival'?'绯鸢 · 超频':'风暴鳐 · 狂潮',6,1.32)
  if(e.type==='evade')shout(s,e.kind==='rival'?'躲开强光':'穿越潮环',4,.79)
  if(e.type==='return')shout(s,e.perfect?'精准回潮  +53':'回潮  +27',5,1.05)
  if(e.type==='burst'&&e.powered&&e.targets)shout(s,e.cascade?'过载折射':e.targets>1?'折射连锁  ×'+e.targets:'满能折射',3,.84)
  if(e.type==='break'&&s.combo>2)shout(s,'连续清除  ×'+s.combo,1,.78)
  if(e.type==='wave')shout(s,'0'+(s.stage+1)+'   '+docks[s.stage].name,4,1.21)
  if(e.type==='damage')shout(s,'耐久  −'+e.amount,4,.66)
  if(e.type==='repair')shout(s,'回收能量',1,.59)
  if(e.type==='clear')shout(s,'干扰已清除',2,1.03)
}
export function renderInfo(s,stage){
  const hero=s.hero,site=docks[s.stage],dock=s.phase==='dock',boss=s.mobs.find(m=>m.type==='boss'||m.type==='rival'),duel=s.rules.mode==='duel'
  const low=hero.hp<=hero.max*.27
  say('sector',duel?'机甲对决':site.id+' / 03　'+site.name)
  const range=Math.hypot(site.x-hero.x,site.z-hero.z)
  const inside=range<2.75
  const target=duel?(!boss?'对决完成':boss.aegis?'蓄满松手，击破紫环':boss?.stage2?'绯鸢超频 · 留意强光':'海燕  VS  绯鸢'):dock?(inside?'正在重启 '+Math.floor(s.progress*100)+'%':'前往发光信标'):boss?'避开红线，击破风暴鳐':s.stage===2?'清除剩余干扰':'清除干扰 · '+(s.kills-[0,5,12][s.stage])+' / '+[5,7,4][s.stage]
  say('objective',target)
  say('score',String(s.score).padStart(6,'0'))
  say('count','释放 '+s.releases+'　回潮 '+s.parries)
  show('boss',!!boss);if(boss)set(el('boss').firstElementChild,(duel?'绯鸢':'风暴鳐')+'  '+Math.ceil(boss.hp*100/boss.max)+'%');if(boss)bossBar.style.width=Math.round(1000*boss.hp/boss.max)/10+'%'
  say('hp-label','耐久  '+hero.hp+' / '+hero.max)
  setWidth('life',hero.hp/hero.max)
  el('life').style.background=low?'#ff704f':''
  setWidth('resonance',s.bank/100)
  const useTouch=touch()
  const w=innerWidth,h=innerHeight,vert=w/h<.87
  if(s.time>until)note=''
  show('notice',!!note)
  say('notice',note)
  const pointer=stage.project(site,2.63),pilot=stage.project(hero,.13)
  show('way',dock&&!inside)
  if(dock&&!inside){
    const border=useTouch&&vert?176:useTouch?91:110
    const x=cap(pointer.x,68,w-68),y=cap(pointer.y,vert?156:77,h-border)
    const orientation=Math.atan2(site.z-hero.z,site.x-hero.x)*180/Math.PI
    place(tag,x,y)
    chevron.style.transform='rotate('+(orientation+135)+'deg)'
    set(label,site.name+' · '+Math.ceil(range)+' m')
  }
  show('energy',hero.charge>0&&!dock)
  if(hero.charge>0){
    const charged=hero.charge>.96||s.bank>=100
    place(el('energy'),cap(pilot.x,50,w-50),cap(pilot.y+12,55,h-47))
    progress.style.width=(charged?100:Math.floor(hero.charge*100))+'%'
    progress.style.background=charged?'#ffcf63':''
    set(text,charged?'松开折射':'聚能  '+Math.floor(hero.charge*100)+'%')
  }
  const warning=s.bullets.some(b=>Math.hypot(b.x-hero.x,b.z-hero.z)<6.1&&((hero.x-b.x)*b.vx+(hero.z-b.z)*b.vz)>0)
  const now=useTouch?'右下长按连发，蓄满后松开':'长按 J 连发，蓄满后松开'
  const move=useTouch?'拖动左下摇杆':'用 WASD 或方向键'
  let cue=''
  const armored=s.mobs.find(a=>a.aegis&&(a.wallFlash>0||a.id===s.focus))
  if(duel&&boss?.move==='lance'&&boss.alert>0)cue=boss.alert>.44?'红线即将锁定 · 向侧面移动':useTouch?'现在点回潮或折跃':'现在按 K 回潮或空格折跃'
  else if(!dock&&s.fronts.some(a=>!a.done))cue=useTouch?'潮环靠近时点回潮或折跃':'潮环靠近时按 K 回潮或空格折跃'
  else if(dock)cue=inside?'留在光圈内，正在重启':move+'进入绿圈'
  else if(warning&&hero.guardCD===0&&s.parries<2)cue=useTouch?'现在点回潮，反送能量':'现在按 K 回潮，反送能量'
  else if(armored)cue=hero.charge>.96?'现在松开，击破紫环':'紫环护甲 · 蓄满松手或用回潮击破'
  else if(s.bank===100)cue='过载就绪 · 聚能后松开'
  else if(!s.full&&s.time<20&&hero.charge===0)cue=now
  else if(s.parries===0&&s.mobs.some(a=>a.alert>0))cue=useTouch?'红线预警 · 靠近时点回潮':'红线预警 · 靠近时按 K 回潮'
  else if(!s.dashes&&s.stage>0&&s.local<3.65)cue=useTouch?'移动时点折跃，快速闪避':'移动时按空格，快速闪避'
  show('prompt',!!cue);set(emphasis,cue)
  set(fireText,hero.charge>.96?'松开':hero.charge?'聚能':'长按')
  for(const o of controls){
    const cd=hero[o.id+'CD'],name=cd>.045?cd.toFixed(1)+'s':o.name
    set(o.tag,name);o.button.classList.toggle('cd',cd>0)
    if(o.command.nodeValue!==' '+name)o.command.nodeValue=' '+name
  }
  edge.style.boxShadow=hero.hurt>0?'inset 0 0 12vh rgba(255,45,26,'+hero.hurt*1.84+')':low?'inset 0 0 9vh #ff342843':''
}

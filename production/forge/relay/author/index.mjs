// 同屏轮流，仅供作者自选。提示只读公开快照，不推演未来或发送按键。
import {createGestures as nativeGestures} from '../player.mjs'

export const game=Object.freeze({
  label:'同屏接力',short:'双桨灯会',unit:'盏',discrete:true,
  variants:Object.freeze({sweep:'踩盘互开两座桥，两人一起到亭',switch:'算好往返路费，选渡口交灯',pulse:'共用体力，轮流划桨连中两次'}),
  omits:'单人可换手，双人同屏轮流。没有同时操控、在线联机或匹配。'
})
const roles=['阿栗','团团']
const valid=c=>c?.engine==='relay'&&!c.challenge&&['sweep','switch','pulse'].includes(c.pattern)&&
  (c.target==null||[3,5,7].includes(c.target))&&(c.world==null||['ink','neon','alpine','dusk'].includes(c.world))&&
  (c.difficulty==null||['easy','normal','hard'].includes(c.difficulty))&&(c.feel==null||['snap','flow','weight'].includes(c.feel))&&
  (c.seed==null||Number.isInteger(c.seed)&&c.seed>0&&c.seed<=9999)
export function gestureFactory(c){return valid(c)?nativeGestures:null}
export function createGestures(c){return gestureFactory(c)?.(c)??null}
export function controlScheme(c){
  if(!valid(c))return null
  return {
    sweep:['换人','左右走，上下选人，空格换人。踩住盘再让搭档过桥',true],
    switch:['接力','左右走，上下选人。空格换人，同列交灯，交灯后回亭一步',true],
    pulse:['划桨','白箭进绿区按空格。左键阿栗，右键团团，↓ 休息',true]
  }[c.pattern]
}
export function firstStep(c){
  if(!valid(c))return null
  return '同屏轮流。'+{
    sweep:'先走到彩盘，再换搭档过门踩盘。',
    switch:'先走向渡口，给接灯人留回程路费。',
    pulse:'白箭进绿区点船或按空格，轮流连中两桨。'
  }[c.pattern]
}
export function describeMechanism(c){
  if(!valid(c))return null
  const [verb,choice,cost,visible,limit]={
    sweep:['踩盘让搭档过桥','先踩盘还是先到门前？','撞门白花一步','搭档过门后门会常开','两人都到灯亭才点灯'],
    switch:['同列交灯再回亭','省梯费还是少跑回程？','接灯人来回都要花钱','交灯扣梯费，灯换到搭档手里','交灯后只能由接灯人送回'],
    pulse:['两人轮流划桨','接一桨还是先休息？','休息会断连，超时扣两点','两桨连中点亮一盏灯','每盏只休一次，体力跨灯保留']
  }[c.pattern]
  return {verb,choice,cost,visible,limit}
}
export function decisionFor(c){
  const d=describeMechanism(c)
  if(!d)return null
  const [move,alternative]={
    sweep:['踩住近盘，让搭档过门。','先让搭档停在门前，再换人开门。'],
    switch:['先看梯费，再加两人的路钱。','挑靠亭的渡口，少走回程，但送灯人要多走。'],
    pulse:['等白箭进金心再划，接上前一桨。','按 ↓ 换手，最多补两点，再连划两次。']
  }[c.pattern]
  return {prompt:d.choice,move,cost:d.cost,alternative}
}

// embed.playerSource 只取这个函数的源码，因而所有开场判断都在函数内。
// 两参调用只用于首分前。第三参仅供 livePrompt 在后续各盏灯复用。
export function openingPrompt(c,s,ongoing=false){
  const n=x=>Number.isInteger(x)&&x>=0&&x<10000,side=i=>i?'下':'上',name=i=>i?'团团':'阿栗'
  if(c?.engine!=='relay'||c.challenge||!['sweep','switch','pulse'].includes(c.pattern)||!s||
    s.status!=='playing'||s.phase!=='play'||s.mode!=null&&!['playing','ready'].includes(s.mode)||
    ![3,5,7].includes(c.target)||!n(s.score)||s.score>=c.target||s.score>0&&ongoing!==true||
    !Number.isSafeInteger(s.tick)||s.tick<0||s.move!==0||s.transfer!==0||s.pending!==0||
    s.held!==0||s.queued||s.wait||!n(s.energy)||s.energy===0||!n(s.capacity)||s.energy>s.capacity||
    ![0,1].includes(s.active)||![0,1].includes(s.leader)||!['snap','flow','weight'].includes(s.feel)||
    !['easy','normal','hard'].includes(s.difficulty)||!['dusk','ink','alpine','neon'].includes(s.world)||!n(s.seed)||!s.seed)return null
  for(const k of ['engine','pattern','world','difficulty','feel','seed','target'])
    if(c[k]!=null&&s[k]!==c[k])return null
  const card=(question,check,limit)=>[question,check,limit].every(v=>v&&v.length<=20)&&question.endsWith('？')
    ?{question,check,limit}:null
  const a=s.active,b=1-a,leader=s.leader,helper=1-leader
  const reset=(resource,amount)=>card(resource+'还够到亭吗？','点「重来」从第一盏再试','还差'+amount+(resource==='脚力'?'步':'枚')+'，本局不能补给')
  if(c.pattern==='pulse'){
    if(!n(s.clock)||!n(s.deadline)||!n(s.windup)||s.clock>=s.deadline||
      ![s.landing,s.center,s.window].every(x=>Number.isFinite(x)&&x>=0&&x<=1)||
      !s.window||![0,1].includes(s.streak)||typeof s.rest!=='boolean')return null
    const who='轮到'+name(a)+'，'
    if(s.deadline-s.clock<=s.windup)
      return card(who+'还来得及吗？',s.rest?'按↓或点休息换手':'等换手再看白箭','这桨来不及，超时会扣两点')
    const last=s.streak===1&&s.score+1===s.target
    const gold=s.energy===1&&!last
    const check='白箭进'+(gold?'金心':'绿区')+'按空格或点船'
    const caution=s.energy<=2&&s.rest?'按↓或点休息补体，会断连':
      !s.rest?'本盏已休息，划空扣两点':s.streak?'再中一桨点灯，休息会断连':'连中两桨点灯，划空扣两点'
    return card(ongoing===true?who+(s.streak?'怎么接第二桨？':'什么时候划？'):'白箭到哪儿再划？',check,caution)
  }
  const gate=c.pattern==='sweep',edge=gate?5:4,inside=x=>n(x)&&x<=edge
  if(s.cols!==edge+1||![0,edge].includes(s.finish)||s.start!==edge-s.finish||
    !Array.isArray(s.actors)||s.actors.length!==2||![0,1].every(i=>s.actors[i]?.id===i&&inside(s.actors[i].col)))return null
  const x=i=>s.actors[i].col,dist=(i,j)=>Math.abs(x(i)-j)
  function walk(i,j,question,limit){
    const point=side(i)+'排第'+(j+1)+'岛'
    const key=i===a?(x(i)<j?'按→':'按←')+dist(i,j)+'次':(i?'按↓':'按↑')+'换'+name(i)
    return card(question,key+'，或点'+point,limit)
  }
  if(gate){
    if(![s.plates,s.gates,s.latched,s.open].every(r=>Array.isArray(r)&&r.length===2)||
      ![0,1].every(i=>[s.plates[i],s.gates[i]].every(v=>inside(v)&&v>0&&v<edge)&&
        typeof s.latched[i]==='boolean'&&s.open[i]===(s.latched[i]||x(1-i)===s.plates[1-i])))return null
    const must=i=>s.latched[1-i]?dist(i,s.finish):dist(i,s.plates[i])+Math.abs(s.finish-s.plates[i])
    const need=must(0)+must(1)
    if(need>s.energy)return reset('脚力',need-s.energy)
    if(s.latched.every(Boolean)){
      const i=x(a)===s.finish?b:a
      return walk(i,s.finish,'桥已开，谁还没到亭？','两人都到灯亭才得分')
    }
    // 一人守住盘，另一人穿门。第一扇门常开后，守盘任务转到另一排。
    const cross=s.latched[helper]?leader:helper,guard=1-cross
    if(!s.open[cross])return walk(guard,s.plates[guard],name(guard)+'怎么开门？',
      s.event==='closed'?'撞门耗一步，先踩住彩盘':'踩住彩盘，搭档才能过门')
    const to=s.latched[guard]?s.finish:s.plates[cross]
    return walk(cross,to,'谁先过门？',name(guard)+'先别动，过门后门常开')
  }
  const rows=s.roads,f=s.fares,price=v=>n(v)&&v>0&&v<=32
  if(!Array.isArray(rows)||rows.length!==2||![0,1].every(i=>Array.isArray(rows[i])&&rows[i].length===4&&
    [0,1,2,3].every(j=>price(rows[i][j])))||!Array.isArray(f)||f.length!==5||![1,2,3].every(i=>price(f[i]))||
    typeof s.handed!=='boolean'||s.carrier!==(s.handed?helper:leader))return null
  const toll=(i,from,to)=>rows[i].slice(Math.min(from,to),Math.max(from,to)).reduce((t,k)=>t+k,0)
  if(s.handed){
    const back=toll(helper,x(helper),s.finish)
    if(back>s.energy)return reset('路钱',back-s.energy)
    return walk(helper,s.finish,'谁把灯送回亭？','灯在'+name(helper)+'手里，回程还要'+back+'枚')
  }
  const routes=[1,2,3].map(j=>({j,need:toll(leader,x(leader),j)+toll(helper,x(helper),j)+f[j]+toll(helper,j,s.finish)}))
  const cheapest=Math.min(...routes.map(r=>r.need))
  if(cheapest>s.energy)return reset('路钱',cheapest-s.energy)
  const meeting=routes.find(r=>x(0)===r.j&&x(1)===r.j)
  if(!!meeting!==s.canPass)return null
  if(meeting&&meeting.need<=s.energy)return card('两人对齐，交灯吗？','按空格，或点亮起的梯费',
    '梯费'+f[meeting.j]+'枚，回程还要'+(meeting.need-f[meeting.j])+'枚')
  const options=routes.filter(r=>r.need<=s.energy)
  // 只推荐负担得起的一步。优先沿已经选中的渡口走，不要求选最便宜的。
  const {j}=options.find(r=>x(leader)===r.j)||options.find(r=>x(helper)===r.j)||
    options.sort((u,v)=>dist(leader,u.j)-dist(leader,v.j))[0]
  const i=x(a)===j?b:a
  return walk(i,j,meeting?'这里交灯够回亭吗？':'两人在哪一列交灯？',
    meeting?'这里不够回程，先改道':'同列再交灯，接灯人还要回亭')
}
export function livePrompt(c,s){return openingPrompt(c,s,true)}
export function feedbackFor(c,s){
  if(s?.mode!=null&&s.mode!=='playing')return ''
  const p=livePrompt(c,s)
  if(!p)return ''
  if(c.pattern==='pulse'&&s.age<40){
    if(s.event==='other')return '按错角色，轮到'+roles[s.active]+'划桨'
    if(s.event==='used')return '这盏灯已经休息过了'
    if(s.event==='late')return '等得太久，已扣体力换手'
  }
  return p.limit
}
// 仅在确有结果时提示。前后帧相隔很久时，跨灯刷新不算资源奖励。
export function observedEffect(c,a,b){
  const natural=x=>Number.isSafeInteger(x)&&x>=0
  if(!valid(c)||a?.status!=='playing'||!['playing','won','lost'].includes(b?.status)||
     ![a,b].every(s=>natural(s.score)&&natural(s.tick)&&natural(s.energy)&&s.energy<=s.capacity&&[0,1].includes(s.active)&&
       [3,5,7].includes(s.target)&&s.score<=s.target&&s.mode!=='paused')||
     b.tick<=a.tick||b.score<a.score||a.score===a.target||(b.status==='won')!==(b.score===b.target))return ''
  for(const k of ['engine','pattern','world','feel','target','difficulty','seed'])
    if(a[k]!==b[k]||c[k]!=null&&c[k]!==b[k])return ''
  const up=k=>natural(a[k])&&natural(b[k])&&b[k]>a[k]
  const actor=roles[b.active]
  if(b.score>a.score)return '点亮'+(b.score-a.score)+'盏灯'+(b.status==='lost'?'，体力耗尽':'')
  if(b.status==='lost')return ({steps:'脚力耗尽，两人未到齐',fare:'路钱不足，没能送回亭',tired:'体力耗尽，连划中断'})[b.reason]||''
  if(b.phase!=='play')return ''
  if(c.pattern==='pulse'){
    const gain=b.energy-a.energy
    if(up('rests'))return '休息换手'+(gain>0?'，体力+'+gain:'')+(a.streak&&!b.streak?'，连划中断':'')
    if(up('misses'))return (b.lastStroke?.grade==='late'?'超时':'错过落点')+'，换'+actor+'划桨'
    if(up('strokes'))return (up('perfect')?'正中金心':'划进绿区')+(gain>0?'，体力+'+gain:gain<0?'，体力−'+(-gain):'')+'，换'+actor
    if(up('serial')&&b.event==='other')return '按错角色，轮到'+actor
    if(up('serial')&&b.event==='used')return '这盏灯已经休息过了'
    return ''
  }
  const spent=a.energy-b.energy
  if(c.pattern==='sweep'){
    if(up('bumps'))return '门没开，撞门耗了'+(b.bumps-a.bumps)+'步'
    if(up('opens'))return '过门了，桥门常开'
    if(b.open?.some((open,i)=>open&&a.open?.[i]===false))return '踩住了，搭档的门打开了'
    if(b.open?.some((open,i)=>!open&&a.open?.[i]===true))return '松开了彩盘，门又关上了'
  }else{
    if(up('passes')&&b.handed)return '灯交给'+roles[b.carrier]+'，余'+b.energy+'枚'
    if(b.canPass&&!a.canPass)return '两人目标同列，别忘了回程费'
    if(up('serial')&&b.event==='stay')return '灯已交出，只能由接灯人回亭'
  }
  if(up('moves')&&spent>0)return (b.move?'正在走':'走了')+(b.moves-a.moves)+'格，'+(c.pattern==='switch'?'路钱':'脚力')+'−'+spent
  if(up('switches')&&a.active!==b.active)return '换'+actor+'走'+(b.active?'下':'上')+'路'
  return ''
}
export function describeResponse(c){
  if(!valid(c))return ''
  const i=['snap','flow','weight'].indexOf(c.feel)
  return (c.pattern==='pulse'?['按下即落桨','按下四帧后落桨','按下九帧后落桨']:
    ['七帧走一格，连走快','十二帧走一格，连走稍慢','十九帧走一格，长按才连走'])[i]||''
}
export function feelChoices(c){
  const clock={standard:'原速',steady:'原速',quick:'整局较快',relaxed:'整局较慢',watch:'松键后略放慢',think:'松键后明显放慢',strike:'得分后短暂放慢'}
  const tempo=c?.tempo??'standard'
  if(!valid(c)||!c.feel||!c.difficulty||typeof tempo!=='string'||!Object.hasOwn(clock,tempo))return null
  const boat=c.pattern==='pulse'
  return {question:boat?'按下多久落桨？':'走一格要多久？',clock:clock[tempo],
    exercise:boat?'同一刻按一次，看何时落桨。':'朝灯亭方向轻点一步，看何时落地。',
    boundary:boat?'只测起桨延迟，能否命中还要看白箭。':'只测一步，连走另计。',
    origin:'只描述当前自选原型。',
    options:['snap','flow','weight'].map(feel=>({feel,label:describeResponse({...c,feel}),current:c.feel===feel}))}
}
export function measureFeel(c,create){
  const menu=feelChoices(c)
  if(!menu||typeof create!=='function')return null
  const direction=c.pattern==='pulse'?'action':create({...c}).snapshot().direction>0?'right':'left'
  const options=menu.options.map(o=>{
    const game=create({...c,feel:o.feel})
    let reading=null
    for(let ticks=0;ticks<40;ticks++){
      game.step(1/60,ticks?{}:{[direction]:true})
      const s=game.snapshot()
      if(direction==='action'?s.lastStroke!=null:s.moves===1&&!s.move){
        reading={ticks,text:ticks?'约 '+Math.round(1000*ticks/60)+' 毫秒':'当帧落桨'}
        break
      }
    }
    return {...o,reading,caption:reading?.text??'本段未测出'}
  })
  return {...menu,direction,options,unit:'按局内时间测量，非设备延迟'}
}

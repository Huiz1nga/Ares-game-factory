// 供工作台复核的短文案。手势、取舍和演示按键直接委托给真实组件。
import * as relay from '../../../production/forge/relay/adapter.mjs'
const clocks={standard:'原速',steady:'原速',quick:'整局较快',relaxed:'整局较慢',watch:'松键后略放慢',think:'松键后明显放慢',strike:'得分后短暂放慢'}
const tiers=['snap','flow','weight']
export const game={
  label:'同屏接力',short:'双桨灯会',omits:'共用一套按键，单人可换手。没有同时操控、远程联机或匹配。',
  variants:{sweep:'轮流踩盘开桥，两人到亭',switch:'算往返路费，同列交灯',pulse:'轮流划桨，共用体力连中两次'}
}
// 只供自选。标签描述原型实际操作，不从“多人”“合作”等题材词反推来源。
const moves={
  sweep:[['双人解谜','踩踏板','开门接应','轮流换人'],'踩盘开桥','过门前离盘，桥门关上','先站到门前，还是先踩盘','撞门也花一步脚力','每排只能横走，过门后常开'],
  switch:[['物品接力','渡口交接','往返路费','路线规划'],'同列交灯','交灯扣梯费，接应者带灯回亭','接应者少跑，还是挑便宜的梯子','接应者来回要付两趟钱','每盏只交一次，交灯后不能换回'],
  pulse:[['轮流行动','划桨合拍','共享体力','休息换手'],'交替划桨','白箭是落点，连中两桨亮一盏','等金心，还是先休息','休息断连，超时扣两点体力','每盏只休一次，体力跨灯保留']
}
export function source(c){
  if(c?.engine!=='relay'||!['sweep','switch','pulse'].includes(c.pattern)||c.challenge)return null
  if(c.world!=null&&!['neon','ink','dusk','alpine'].includes(c.world))return null
  if(c.target!=null&&![3,5,7].includes(c.target))return null
  if(c.seed!=null&&(!Number.isInteger(c.seed)||c.seed<1||c.seed>9999))return null
  if(c.difficulty!=null&&!['easy','normal','hard'].includes(c.difficulty))return null
  if(c.feel!=null&&!tiers.includes(c.feel))return null
  if(typeof (c.tempo??'standard')!=='string'||!Object.hasOwn(clocks,c.tempo??'standard'))return null
  return relay
}
export function describeMechanism(c){
  if(!source(c))return null
  const [tags,verb,visible,choice,cost,limit]=moves[c.pattern]
  return {verb,visible,choice,cost,limit,tags:[...tags],scope:'同屏轮流，单人可切换。仅供自选。'}
}
export function gestureFactory(c){return source(c)?.createGestures??null}
export function createGestures(c){return gestureFactory(c)?.(c)??null}
export function controlScheme(c){
  const keys=source(c)?.controlScheme(c)
  if(!keys)return null
  return [keys[0],{
    sweep:'左右走，上下选人，空格换人。先踩彩盘再过门',
    switch:'左右走，上下选人。空格换人，同列时交灯，交灯后回亭一步',
    pulse:'白箭进绿区按空格，↓ 休息。也可左键阿栗、右键团团'
  }[c.pattern],keys[2]]
}
export function firstStep(c){
  return source(c)?'同屏轮流。'+{
    sweep:'先踩彩盘，换搭档过门踩另一块。',
    switch:'同列交灯，给接灯人留回亭的钱。',
    pulse:'白箭进绿区就划，连中两次点灯。'
  }[c.pattern]:null
}
export function inputGuide(c,{direct=true}={}){
  const keys=controlScheme(c)
  if(!keys)return null
  const [tap,buttons,limit]={
    sweep:['点一排彩盘，再点另一排的彩盘让搭档过门。','左右走，上下选人，或按「换人」。','点岛逐格走，撞门会停，仍扣一步。'],
    switch:['两排各点同一列的岛，点亮起的梯费交灯。','上下选人，左右走，同列按「接力」交灯。','只点梯子不会让两人自动会合。'],
    pulse:['白箭进绿区点船，点休息能补体。','按「划桨」出手，按下箭头休息换手。','按下后按当前手感落桨，不会等绿区。']
  }[c.pattern]
  return {touch:direct?tap:buttons,buttons,keyboard:keys[1]+'。',
    gamepad:(c.pattern==='pulse'?'下方向休息':'十字键选人走路')+'，A/× 或 RT/R2 '+keys[0]+'。',
    scope:'页面先开始，标准布局第 1 槽。两人共用控制。',
    limit:direct?limit:'本页用屏幕按键。'}
}
export function decisionFor(c){return source(c)?.decisionFor(c)??null}
export function feedbackFor(c,s){
  if(!source(c)||s?.phase!=='play'||s.status!=='playing'||s.mode!=null&&s.mode!=='playing')return ''
  for(const k of ['engine','pattern','world','difficulty','target','seed','feel'])if(c[k]!=null&&s[k]!==c[k])return ''
  if(c.pattern==='sweep'&&s.event==='closed'&&s.age<48)return '撞门扣一步。先让搭档留在盘上。'
  if(c.pattern==='switch'&&s.canPass&&!s.move&&s.actors?.[s.leader]&&s.roads?.[1-s.leader]&&s.fares){
    const i=s.actors[s.leader].col,r=s.roads[1-s.leader]
    const need=s.fares[i]+r.slice(Math.min(i,s.finish),Math.max(i,s.finish)).reduce((a,b)=>a+b,0)
    return '交灯加回亭还要 '+need+' 枚，'+(need>s.energy?'这条路钱不够。':'手上有 '+s.energy+' 枚。')
  }
  if(c.pattern==='pulse'&&!s.pending&&s.rest&&s.streak===1&&s.energy<=3)return '休息会断连，划到金心能补一点。'
  return ''
}
export function makeDemo(c){
  const clip=source(c)?.makeDemo(c)
  if(!clip)return null
  // 思考节奏松键后只走 0.38 倍。保留原始两次按键，留足两步各 19 帧落地时间。
  return c.pattern==='pulse'?clip:{...clip,frames:112}
}
export function explainFeel(c){
  const v=source(c)?.explainFeel(c)
  return v?{...v,limit:v.limit+'局内帧数，'+clocks[c.tempo??'standard']+'。'}:null
}
export function feelChoices(c){
  if(!source(c)||!c.feel||!c.difficulty)return null
  const boat=c.pattern==='pulse'
  return {question:boat?'按下后多久落桨？':'走一格要多久？',
    exercise:boat?'同一刻划一次，看按下到落桨的间隔。':'向灯亭轻点一步，等两脚落地。',
    boundary:boat?'这里测起桨延迟，命中还要看绿区。':'只走一格，长按连走另计。',
    clock:clocks[c.tempo??'standard'],origin:'仅描述这局原型，手动选择归为自己设计。',
    options:tiers.map(feel=>({feel,label:relay.explainFeel({...c,feel}).label,current:feel===c.feel}))}
}
// 以真实输入后的第一帧为 0。只测玩家可见动作何时完成，不读预置 travel / windup 充当实测。
export function measureFeel(c,create){
  const menu=feelChoices(c)
  if(!menu||typeof create!=='function')return null
  const direction=c.pattern==='pulse'?'action':create({...c}).snapshot().direction>0?'right':'left'
  const options=menu.options.map(v=>{
    const scene=create({...c,feel:v.feel})
    let reading=null
    for(let ticks=0;ticks<=40;ticks++){
      scene.step(1/60,ticks?{}:{[direction]:true})
      const s=scene.snapshot()
      if(direction==='action'?s.lastStroke!=null:s.moves===1&&s.move===0){
        reading={ticks,text:ticks?'约 '+Math.round(ticks*1000/60)+' 毫秒':'当帧落桨'}
        break
      }
    }
    return {...v,reading,caption:reading?.text??'未测出'}
  })
  return {...menu,options,direction,unit:'按局内 60 帧每秒计，设备延迟另计'}
}
export function chooseFeel(c,feel){
  if(!feelChoices(c)||!tiers.includes(feel))return null
  return feel===c.feel?null:{slot:2,key:'~'+feel+'.'+(c.tempo??'standard'),manual:true,preview:{...c,feel}}
}
export function choicesFor(create,c){
  const results=measureFeel(c,create)
  if(!results)return null
  return Object.fromEntries(results.options.map(v=>[v.feel,{
    action:results.question.replace('？',''),result:v.label+' · '+v.caption,cost:results.boundary,
    measurement:{context:results.unit,input:results.exercise,limit:results.boundary,reading:v.reading}
  }]))
}

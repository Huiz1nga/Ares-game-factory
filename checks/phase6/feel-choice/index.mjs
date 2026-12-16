// A choice describes a local prototype. No title, catalog entry, authorship or score is consulted.
const tiers=['snap','flow','weight']
const patterns=['sweep','switch','pulse']
const tempoNote={
  standard:'原速', steady:'原速', quick:'整局较快', relaxed:'整局较慢',
  think:'松开按键后明显放慢', watch:'松开按键后略放慢', strike:'得分后短暂放慢'
}
const list=(q,labels,exercise,boundary)=>({q,labels,exercise,boundary})
const grid={
  circuit:['机关光标','移动选框不会转动机关。'],
  tactics:['战棋光标','未确认就不会走棋或交回合。'],
  collect:['摆件选框','长按选格不会摆放或交换物品。'],
  merge:['果盘选框','光标走过的格数不等于消除步数。'],
  settle:['地块选框','只看地块，不会施工或花钱。'],
  construct:['搭建光标','到边就停，不消耗材料。'],
  deck:['手牌','只选牌，不会出牌或消耗能量。'],
  workshop:['工位','光标移走不等于开始加工。'],
  idle:['工位','没按键也会生产。这里测换工位，不测产量。'],
  deduce:['线索票','只翻票，不会核对结论或扣印泥。']
}
const motion={
  drive:list('松开方向后，方向盘怎么回正？',['快速回正','平缓回正','慢慢回正'],'向右转 0.2 秒再松方向。','车继续向前，测转向输入的余量，弯道还会改变偏移。'),
  jump:list('跳起时，横移怎么起步？',['迅速横移','逐渐加速','慢慢起步'],'同时按右和跳 0.2 秒，再松开。','惯性档起步较慢，短按反而可能跳得近。'),
  quest:list('队伍跑起来时，怎么迈步？',['快速起跑','平稳起跑','慢慢提速'],'确认出发，向右跑 0.2 秒再松开。','看出发后的跑动，营地选人看不出跑速。'),
  fly:list('松开横移后，想滑多久？',['迅速收住','再滑一下','继续滑行'],'向右飞 0.2 秒再松开。','前进不会停止。总位移也受起步影响。'),
  traverse:list('松手后，脚步怎么收？',['很快收步','缓缓停步','提前收力'],'向前走 0.2 秒再松开。','没有冲刺，沿途补给和路线难度需另试。'),
  survive:list('转弯时想怎样收力？',['急停转向','柔和转向','带着余速'],'向右走 0.2 秒再松开。','只看横移。移动速度、拾取和闪避能力也会随档位变化。'),
  sport:list('松开方向后怎么停？',['快速收住','平滑收住','带点惯性'],'向右按 0.2 秒再松开。','还没有击球，不能推断落点或命中率。'),
  expedition:list('停划后还想滑多远？',['快速停稳','滑一小段','长滑收力'],'在浅水空包向右游 0.2 秒再松开。','观察水平方向。负重和深水潮流要在实局另试。'),
  aim:list('准星停下时想要什么感觉？',['快速定住','平滑减速','带惯性滑动'],'移动准星向右 0.2 秒再松开。','只看准星，不测拍摄是否成功。不同档位也会改变判定范围。')
}
const other={
  story:list('按确认后，还想留多久改主意？',['按下就确认','短暂可撤','多留一会'],'确认后立刻改方向，看能否撤回。','回信页的改口次数另算。'),
  pulse:list('敲击容易偏早还是偏晚？',['早晚一样','常按早了','常按晚了'],'用同一拍点试早按和晚按。','拍速固定。这里比较允许误差，按得准时三档可能完全一样。'),
  stealth:list('沿屋顶移动，想怎么迈步？',['快速走格','平稳走格','慢一步看路'],'向上走一格。','停在同一行不代表总步数相同。'),
  duel:list('换台时想跳多快？',['迅速落台','适中腾空','延长腾空'],'朝有相邻台的一侧点一次。','空中再次按键有缓冲，不能按跳时推算连击。'),
  logic:list('走一步时，想看多快的位移？',['迅速落格','平稳移格','慢看过程'],'点一下可走的方向，看何时站稳。','目标格可能完全一样。撞墙次数不代表走出步数。'),
  dispatch:list('派出信使后，希望多久到站？',['快速到站','正常巡航','慢看航程'],'派第一艘艇，等到靠岸。','到站后仍需等待结算，不保证多完成订单。')
}
function spec(c) {
  if(typeof c?.engine!=='string'||typeof (c.tempo??'standard')!=='string'||!tiers.includes(c.feel)||!patterns.includes(c.pattern)||
     !['easy','normal','hard'].includes(c.difficulty)||!Object.hasOwn(tempoNote,c.tempo??'standard'))return null
  const e=c.engine
  if(Object.hasOwn(grid,e)){
    const [subject,boundary]=grid[e]
    return list('按住方向键，'+subject+'多快开始连换？',
      ['很快连换','稍等再连换','长按才连换'],'按住同一方向，看第一次移动后多久再动。',boundary+' 轻点一次通常看不出连换速度。')
  }
  if(Object.hasOwn(motion,e)){
    const v=motion[e]
    if(e==='sport')return {...v,q:'松开方向，'+(c.pattern==='switch'?'球员':'准线')+'怎么停？'}
    return v
  }
  if(!Object.hasOwn(other,e))return null
  const v=other[e]
  if(e==='pulse')return {...v,boundary:v.boundary+(c.pattern==='switch'?' 还要按对左右轨。':c.pattern==='sweep'?' 长音还要按时松手。':'')}
  return v
}
export function feelChoices(c) {
  const v=spec(c)
  if(!v)return null
  return {question:v.q,exercise:v.exercise,boundary:v.boundary,
    clock:c.engine==='pulse'?'固定拍速':tempoNote[c.tempo??'standard'],
    origin:'仅说明生成原型。手选后归为自己设计，参考作品只保留为灵感。',
    options:tiers.map((feel,i)=>({feel,label:v.labels[i],current:feel===c.feel}))}
}
// Only call on explicit user selection. A no-op must not change the source of a choice.
export function chooseFeel(c,feel) {
  if(!spec(c)||!tiers.includes(feel))throw new RangeError('未知玩法、档位或节奏')
  if(feel===c.feel)return null
  return {slot:2,key:'~'+feel+'.'+(c.tempo??'standard'),manual:true,preview:{...c,feel}}
}
const ms=t=>Math.round(1000*t/60)
function inputPlan(c,start) {
  const e=c.engine
  if(Object.hasOwn(motion,e)){
    const key=e==='traverse'?'up':'right'
    return {kind:'release',key,frames:60,keys:t=>e==='quest'&&t===0?{action:true}:
      t>=6&&t<18?{[key]:true,action:e==='jump'}:{}}
  }
  if(Object.hasOwn(grid,e)){
    const x=start.cursor??start.selected
    const key=start.cols&&x%start.cols>=start.cols/2?'left':'right'
    return {kind:'repeat',frames:42,key,keys:()=>({[key]:true})}
  }
  if(e==='pulse')return {kind:'music',frames:0,key:start.next?.key,keys:()=>({})}
  const move=e==='logic'?start.previews?.filter(x=>!x.block).sort((x,y)=>y.tiles-x.tiles)[0]:null
  if(e==='logic'&&!move)return null
  const key=move?.key??({stealth:'up',duel:start.lane+1>=start.pads?.length?'left':'right',story:'action',dispatch:'action'})[e]
  return {key,kind:'duration',to:move?.to,frames:e==='dispatch'?94:40,keys:t=>t?{}:{[key]:true}}
}
function measurement(c,scene,initial,tape){
  const e=c.engine
  if(!tape)return null
  if(tape.kind==='music'){
    const {earlyTicks,lateTicks,bpm}=initial
    if(![earlyTicks,lateTicks,bpm].every(Number.isFinite))return null
    return {earlyTicks,lateTicks,bpm,text:'可早 '+ms(earlyTicks)+' / 晚 '+ms(lateTicks)+' 毫秒'}
  }
  const axis=({drive:'steering',traverse:'vz',sport:'velocity'})[e]??'vx'
  let pos=initial.cursor??initial.selected, first, startSpeed, release, remaining
  for(let t=0;t<tape.frames;t++){
    scene.step(1/60,tape.keys(t))
    const s=scene.snapshot()
    if(s.status!=='playing')return null
    if(tape.kind==='release'){
      const value=Math.abs(s[axis])
      if(!Number.isFinite(value))return null
      if(t===11)startSpeed=value
      if(t===17)release=value
      if(t===23)remaining=value
      if(t>=23 && release>0){
        const pct=Math.round(100*remaining/release)
        const text=['jump','quest'].includes(e)?'起步 0.1 秒横速 '+Math.round(startSpeed)+' 单位/秒':
          (e==='drive'?'转向量':'速度')+'余 '+pct+'%'
        return {axis,startSpeed,release,remaining,pct,text}
      }
    }else if(tape.kind==='repeat'){
      const next=s.cursor??s.selected
      if(next!=null&&next!==pos){
        if(first!=null)return {ticks:t-first,text:'约 '+ms(t-first)+' 毫秒后再动'}
        first=t;pos=next
      }
    }else{
      const ticks=e==='logic'&&s.player===tape.to&&s.turn===1&&!s.motionFrames?t:
        e==='duel'&&s.jumps===1&&!s.airborne?t+1:
        e==='stealth'&&s.steps===1?t+1:
        e==='story'&&s.phase==='reply'?t:
        e==='dispatch'&&s.crew[0].mode==='docked'?t+1:null
      if(ticks!=null)return {ticks,text:ticks?'约 '+ms(ticks)+' 毫秒':'当帧确认'}
    }
  }
  return null
}
// Independent, normalized game-time exercise, not the default comparison clip.
// Same input prefix on fresh scenes. A threshold stops only that side's measurement.
export function measureFeel(c,create) {
  const menu=feelChoices(c)
  if(!menu)return null
  const tape=inputPlan(c,create({...c}).snapshot())
  const options=menu.options.map(option=>{
    const clone={...c,feel:option.feel}
    const scene=create(clone)
    const value=measurement(clone,scene,scene.snapshot(),tape)
    return {...option,reading:value,caption:value?.text??'本段未测出'}
  })
  const unit=tape?.kind==='release'?
    (['jump','quest'].includes(c.engine)?'同一起步，按右 0.1 秒后的横向速度':'方向松开 0.1 秒后，相对松开前的同轴余量'):
    tape?.kind==='music'?'本局首拍的判定窗口':'按局内时间测量，非设备延迟'
  return {...menu,options,unit,direction:tape?.key??null}
}
// Preserve the existing real-time pair (tempo included), and never adopt the other side.
export function compareFeel(c,feel,create,paired) {
  const change=chooseFeel(c,feel)
  if(!change)return null
  const take=paired(create,{...c},change.preview,2)
  while(take.step()){}
  const end=take.sides.map(x=>x.metric)
  const cue=take.timingOnly?'动作时间不同，本段棋局相同。':
    !take.first?'本段未看出读数差异。':take.sameEnd?'中间有差别，最后读数相同。':'并排看相同输入的结果。'
  return {cue,first:take.first?.tick??null,frames:take.tick,end,sameEnd:take.sameEnd,timingOnly:take.timingOnly}
}

// Pass compact(plan) from the caller. No normalization, rewriting or saving of other picks.
// This returns a proposed recipe only. The caller should preview readRecipe() before adoption.
export function manualRecipe(recipe,config,feel) {
  const selection=chooseFeel(config,feel)
  if(!selection)return null
  if(recipe?.version!==1||!Array.isArray(recipe.ids)||recipe.ids.length!==3||
    !recipe.options||typeof recipe.options!=='object')throw new TypeError('请传当前作品的完整配方')
  const old=recipe.options.picks??[null,null,null]
  if(!Array.isArray(old)||old.length!==3)throw new TypeError('缺少三槽选项')
  return {...recipe,ids:recipe.ids.slice(),options:{...recipe.options,picks:[old[0],old[1],selection.key]}}
}


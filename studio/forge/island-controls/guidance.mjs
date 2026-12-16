import {source} from './source.mjs'

// The line sits beside pause and fullscreen controls. The player itself
// prefixes a direct-tap notice only when an adapter is mounted.
export function controlScheme(c){
  const native=source(c)?.controlScheme(c)
  if(!native)return null
  const text=c.engine==='construct'?'方向键选格，搭拆或送礼都按空格':'方向键游动，靠近贝按空格，回船等金环合拢'
  return [native[0],text,native[2]]
}

export function firstStep(c){
  if(!source(c))return null
  return c.engine==='construct'?{
    sweep:'从旗旁横竖搭桥。先选亮屋，再选码头。',
    switch:'照图种草，可转不可翻。拼好选花心。',
    pulse:'照格数围池，花算一格。围好选花心。'
  }[c.pattern]:{
    sweep:'先采浅贝，回上方灯船等金环合拢。',
    switch:'日贝月贝各采一枚，回船等金环合拢。',
    pulse:'换潮前采亮贝，回船等金环合拢。'
  }[c.pattern]
}

// Display just the active input line. Callers with no canvas gestures pass
// direct:false. Gamepad support depends on the browser and the first slot.
export function inputGuide(c,{direct=true}={}){
  const keys=controlScheme(c)
  if(!keys)return null
  const building=c.engine==='construct'
  const tap=building?'点水格搭，再点拆。点带勾目标确认。':'点贝游去采，点加号补氧，点船返航。'
  const pad=building?'四向键选格，按「搭拆」操作。':'四向键游动，靠近贝按「采集」。'
  return {
    touch:direct?tap:pad,
    buttons:pad,
    keyboard:building?'方向键或 WASD 选格，空格搭拆或送礼。':'方向键或 WASD 游动，靠近贝按空格。',
    gamepad:'左摇杆或十字键移动，A/× 或 RT/R2 '+(building?'操作。':'采集。'),
    scope:'先在页面开始。仅读浏览器第 1 槽，按标准布局。',
    limit:!direct?'当前用屏幕键操作。':building?'一次点一格，移动中再点会改选。':c.pattern==='pulse'?'点贝不等潮，采到时才算亮暗。':'进圈补氧，停满才卸货。'
  }
}

export function explainFeel(c){
  if(!source(c)||!c.feel)return null
  const i=['snap','flow','weight'].indexOf(c.feel)
  const build=c.engine==='construct'
  const clocks={
    standard:'',steady:'',quick:'全局 1.12 倍速。',relaxed:'全局 0.82 倍速。',
    watch:'松键后 0.64 倍速。',think:'松键后 0.38 倍速。',strike:'得分才慢放，此段无得分。'
  }
  const tempo=c.tempo??'standard'
  if(!Object.hasOwn(clocks,tempo))return null
  const note=clocks[tempo]
  // First movement consumes one step. Bound the remaining steps by the
  // existing clip's actual hold length, including the active clock rate.
  let repeat
  if(build){
    const delay=[10,19,29][i],clip=source(c).makeDemo(c)
    const rate=tempo==='quick'?1.12:tempo==='relaxed'?0.82:1
    let held=0
    for(let t=0;t<clip.frames;t++)if(clip.keys(t).right)held++
    repeat=Math.ceil(held*rate)<=delay?'先移一格。这段按得短，没到连移时间。':
      '先移一格，按住约 '+Math.round(1000*delay/60)+' 毫秒后开始连移。'
  }
  return {
    label:['灵敏','平顺','惯性'][i]+' · '+(build?'连续选格':'空包游动'),
    how:build?repeat:
      ['起步快，松手后很快停下。','逐渐提速，松手后滑一小段。','起步较慢，松手后滑得更远。'][i],
    limit:(build?'按局内时间计，抵边会停。':'空包浅水，数字是全程画布位移。')+note
  }
}

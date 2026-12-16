// Companion copy for studio/forge/lens. No engine, storage, DOM or timers.
// The timings below describe the existing clips, never drive the simulation.
import {explainFeel as islandFeel} from './island-controls/guidance.mjs'
import {explainFeel as extraFeel} from './extra-controls/guidance.mjs'
export function explainFeel(config){
  if(config?.engine==='construct'||config?.engine==='expedition')return islandFeel(config)
  if(config?.engine==='dispatch'||config?.engine==='deduce')return extraFeel(config)
  const {engine,feel,pattern='sweep',difficulty='normal',tempo}=config||{}
  const unavailable={label:'暂无对照',how:'请先选择可试玩的玩法和手感。',limit:'参数不完整时无法比较。'}
  const i=['snap','flow','weight'].indexOf(feel)
  const level=['easy','normal','hard'].indexOf(difficulty)
  if(i<0||level<0||!['sweep','switch','pulse'].includes(pattern))return unavailable
  const pick=(snap,flow,weight)=>[snap,flow,weight][i]
  const name=pick('灵敏','平顺','惯性')
  const pace=engine==='pulse'?'fixed':tempo||'standard'
  const clock={
    standard:'',steady:'连贯与原速相同。',quick:'紧凑让整局用 1.12 倍速。',relaxed:'舒缓让整局用 0.82 倍速。',
    think:'松键且点按走完才降至 38% 速度。',watch:'松键且点按走完才降至 64% 速度。',
    strike:engine==='logic'?'加分后约 0.12 秒内以 44% 速度运行。':'加分才放慢约 0.12 秒，本段无加分。',
    fixed:'拍速固定，节奏档不生效。'
  }
  if(!Object.hasOwn(clock,pace)||(pace==='fixed'&&engine!=='pulse'))return unavailable
  const tempoName={think:'留白',watch:'观察',strike:'顿挫',quick:'紧凑',relaxed:'舒缓',steady:'连贯'}[pace]
  function tip(ticks,what,how,limit){
    const seconds=Number((ticks/60).toFixed(2))
    return {label:[name,tempoName,what].filter(Boolean).join(' · '),how:'约 '+seconds+' 秒的演示里，'+how+'。',limit:limit+'。'+clock[pace]}
  }
  const ms=n=>Math.round(n*1000/60)
  // Use game time for thresholds. An idle or score clock can change real time
  // while a player is braking or undoing a pending selection.
  const over=pick('起步快','逐渐提速','起步慢')
  switch(engine){
    case 'promise':return tip(92,'换边速度','按住右键，约 '+pick(333,533,733)+' 毫秒后开始连续换边','左右键只选择，确认后才行动')
    case 'roster':return tip(92,'选人速度','按住右键，约 '+pick(233,400,567)+' 毫秒后开始连续换人','移动选框不会派人上场')
    case 'drive':
      return tip(90,'转向回正','先右后左，松手后方向盘'+pick('很快回正','逐渐回正','回正较慢')+'，看车偏离路心多远',
        '车仍在前进，弯道也会改变偏移')
    case 'jump':
      return tip(132,'空中横移','起跳时轻点右，'+over+'，看落地时横移多少',
        '起步慢时，即使有惯性也可能跳得近')
    case 'fly':
      return tip(111,'滑翔余势','向右上飞再松开，横向速度'+pick('很快减小','逐渐减小','降得较慢')+'，看最终位置',
        '前进仍在继续，横移远近还受起步影响')
    case 'traverse':
      return tip(111,'步行收力','向前再斜走，'+over+'，松手后看总共走了多远',
        '路程包含起步和停步，本段没有冲刺')
    case 'survive':
      return tip(90,'转弯收力','先右移再上移，松手后速度'+pick('很快减小','逐渐减小','降得较慢')+'，看转弯后的落点',
        '本段只移动，不能比较闪避效果')
    case 'aim':
      return tip(108,'取景移动','先右再上，松手后星标'+pick('很快收住','渐渐停下','滑得久些')+'，看最后停在哪',
        '本段没拍摄，不能比较拍摄成功率')
    case 'quest':
      return tip(150,'出发跑跳','确认出发后向右跳一次，'+over+'，看落地的位置',
        '要看出发后的跑跳，营地选项不会自己移动')
    case 'sport':{
      const who=pattern==='switch'?'球员':'准线'
      return tip(90,who+'横移','点右再松开，'+who+pick('很快收住','渐渐停下','滑得久些')+'，看横向偏移',
        '本段没有击球，无法比较落球位置')
    }
    case 'stealth':
      return tip(111,'走格速度','先上后下，走一格用时约 '+ms(pick(10,12,15))+' 毫秒，看共走完几格',
        '按局内时间计，停在同一行也可能走了不同步数')
    case 'duel':
      return tip(120,'连续换台','左右交替点五次，每跳用时约 '+ms(pick(10,16,22))+' 毫秒，看实际跳几次',
        '按局内时间计，空中按得太早或已到台边会少跳')
    case 'story':
      return tip(108,'确认后改向','两次确认后分别立即按左、稍后按右，'+pick('这一档按下就确认',
        '约有 67 毫秒能撤回待确认的选择','约有 167 毫秒能撤回待确认的选择'),
        pick('回信页改口另算次数','按局内时间计，回信页改口另算次数','按局内时间计，回信页改口另算次数'))
    case 'pulse':{
      const hold=pattern==='sweep',dual=pattern==='switch'
      const ticks=(hold?[237,206,175]:[217,189,134])[level]
      const early=ms([8,6,4][level]+pick(0,2,-1))
      const late=ms([8,6,4][level]+pick(0,1,2))
      const action=hold?'提早按住再提早松开':dual?(level===2?'提前按左':'提前按左再按右'):
        level===2?'提前按一次':'连续两拍都稍早按'
      return tip(ticks,'固定拍速',action+'，允许早约 '+early+' 毫秒、晚约 '+late+' 毫秒',
        dual?'方向按错也会漏掉这一拍':hold?'长音还要看松手时机':'容许时间不同也可能同判')
    }
  }
  // The first tap moves immediately. Delays govern auto-repeat only.
  const grid={
    circuit:[158,[11,18,25],'机关选位','只移动光标，没操作机关'],
    tactics:[158,[11,17,24],'战棋选位','没有确认落点，回合不会推进'],
    merge:[158,[11,18,25],'果子选位','只移动选框，不交换或合并'],
    collect:[158,[11,18,25],'托盘选位','只移动选框，碰到边缘可能停在同一格'],
    settle:[145,[15,23,31],'地块选位','只看地块，不会施工或花材料'],
    deck:[132,[14,23,31],'切换手牌','只选牌，不会出牌或消耗能量'],
    workshop:[132,[15,23,32],'切换工位','只切工位，不执行订单'],
    idle:[132,[14,22,31],'切换工位','选项不会自动确认，生产仍会继续'],
    logic:[150,[14,20,27],'连续试走','撞到阻挡时，尝试次数可能多于走出的步数']
  }
  if(!Object.hasOwn(grid,engine))return unavailable
  const [ticks,wait,what,limit]=grid[engine]
  const move=engine==='logic'?'依次按住右、上、左、下':ticks===132?'先向右换再向左换':'先往左移再往右移'
  const next=engine==='logic'?'再次试走':ticks===132?'开始连换':'开始连移'
  return tip(ticks,what,move+'，按住同一方向键约 '+ms(wait[i])+' 毫秒后'+next,'等待时长以局内时间计。'+limit)
}

// A plausible analogy can be previewed, but it is not evidence of an exact match.
// Source-checked dossiers retain their original config. Review is independent of a title's identity.
import {calibrate} from '../../library/context-check/index.mjs'
import {assess} from '../../library/intent-review/index.mjs'
import {localizedWitness} from '../../library/store-zh/index.mjs'
import {games,describeResponse,tempos} from './components.mjs'
import {describeResponse as relayResponse,game as relayGame} from '../../production/forge/relay/author/index.mjs'
const questions={
  'actor-not-player':'资料里的动作由其他角色完成',
  'ambiguous-turn':'这里的转弯不一定代表回合',
  'action-without-counter':'只确认了动作类型，闪避与回弹是这局的设计',
  'turn-without-board':'只看到策略或回合，棋盘是本局的设计',
  'puzzle-without-spatial-move':'只确认了解谜方向，具体机关由造场设计',
  'exploration-without-path':'参考提到了探索，徒步找路是本局的设计',
  'vehicle-not-on-foot':'原作有载具，这局改成徒步',
  'horror-without-evasion':'恐怖题材未必需要躲避，追逐是本局的设计',
  'building-without-arrangement':'参考有建造，这局简化为摆放',
  'management-without-production':'管理题材可以有很多玩法，这局选生产经营',
  'cards-without-hand':'参考有卡牌，本局采用手牌资源规则',
  'story-without-choice':'有剧情线索，分支和选项来自本局',
  'check-pilot':'现有资料没有明确说明玩家能否亲自飞行',
  'side-activity':'这可能是原作中的次要活动',
  'base-world-analogy':'这是编辑选取的场景类比',
  'theme-only':'只借题材，配色和特效由造场设计',
  'treatment-not-in-tags':'画面根据题材联想，原作未必有这种色光或特效',
  'speed-by-genre':'快节奏来自类型推演，没有实测按键速度',
  'action-without-pause':'短暂停顿是这局的反馈设计',
  'exploration-without-observation':'观察时间由这局设定',
  'physics-without-momentum':'原作有物理互动，惯性是这局的设计',
  'idle-not-pace':'放置机制未必意味着操作舒缓',
  'pause-against-beat':'音乐拍点不代表得分停顿',
  'indirect':'原作范围更广，这里只演示一种可能玩法',
  'group-not-solo':'参考含有多人配合，本局提供单人练习',
  'unmeasured':'这里只按玩法节奏推演，未测量原作输入参数'
}
const review=(issue)=>({decision:'confirm',issue})
export function audit(record,i,v){
  if(i===0&&v.engine==='promise')return {decision:'veto',issue:'manual-only',note:'承诺与代价仅供自选。'}
  if(i===0&&v.engine==='roster')return {decision:'veto',issue:'manual-only',note:'轮换排阵仅供自选。'}
  if(i===0&&v.engine==='relay')return {decision:'veto',issue:'manual-only',note:'同屏接力仅供自选。'}
  if(i===1&&v.grade&&v.measurement)return {decision:'pass',issue:'',basis:'截图取色'}
  if(v.mode==='dossier')return {decision:'pass',issue:'',basis:'档案'}
  const words=localizedWitness(record,i,v)
  const tags=[record.genre,...record.play||[],...words].join('、')
  // Do not allow a new predicate to suppress an existing veto or contradict an agency guard.
  const initial=assess(record,i,v)
  if(initial.decision==='veto')return initial
  let test=words.length?assess({...record,play:[...record.play||[],...words]},i,v):initial
  if(v.extractor==='localized'&&(!words.length||v.confidence!=='strong')&&test.decision==='pass')test=review(i===2?'unmeasured':'indirect')
  if(test.decision==='veto')return test
  if(i===2&&v.tempo==='think'&&v.feel==='weight'&&/(?:解谜|益智|逻辑|谜题|推理)/.test(v.cues.join(''))&&
    !/(?:规划|预判|思考|回合|轮流|行动点|决策|布阵|布局|布置|计算|择时|取舍|安排|分配)/.test(tags+(record.summary||'')))test=review('unmeasured')
  if(i===2&&v.extractor==='handling'&&v.confidence!=='strong'&&test.decision==='pass')test=review('unmeasured')
  if(i===0){
    if(v.extractor==='chains'&&test.decision==='pass')test=review('indirect')
    if(['operation','actions','mechanism'].includes(v.extractor)&&v.confidence!=='strong'&&test.decision==='pass')test=review('indirect')
    if(v.engine==='stealth'&&!/潜行|躲藏|绕行|隐蔽|潜入|躲猫猫|潜伏|躲避视线|藏身(?!份)/.test(tags))test=review('indirect')
    if(v.engine==='quest'&&!/养成|角色成长|升级|伙伴|宠物|怪物收集|角色收集|小队冒险|角色冒险|招募|收集角色|收集冒险|编组/.test(tags)&&
      !(v.rule==='zh.link.companion'&&words.includes('随行兽')&&words.includes('能力')))test=review('indirect')
    if(v.engine==='idle'&&!/放置|增量|自动生产|点击器|挂机/.test(tags))test=review('indirect')
    if(v.engine==='sport'&&!/足球|射门|高尔夫|网球/.test(tags))test=review('indirect')
    if(v.engine==='settle'&&!/城市|建设|地块|建筑|城镇|殖民|基地|布设|景观|家园|市政|房屋/.test(tags)&&
      !(v.rule==='zh.link.village'&&words.some(k=>['村庄','村落','殖民地'].includes(k))))test=review('indirect')
    if(v.engine==='logic'&&!/空间|机关|开关|推箱|推动|滑动|踏板|环境|路径|迷宫|冰面/.test(tags))test=review('puzzle-without-spatial-move')
    if(v.engine==='aim'&&!/取景|找物|寻物|目标|拍照|摄影|瞄准|精确|射击|FPS/.test(tags)&&!v.codes?.includes('aim'))test=review('indirect')
    if(v.engine==='tactics'&&/团队占点|小队协作|团队争夺|队伍对战/.test(tags))test=review('group-not-solo')
    if(v.engine==='story'&&/社交推理|隐藏身份/.test(tags))test=review('group-not-solo')
    if(v.engine==='workshop'&&/生存制作|开放世界生存|生存建造/.test(tags))test=review('indirect')
    if(v.engine==='jump'&&!/平台|攀爬|跳跃|跳台|跑酷|横版|闯关|翻越/.test(tags))test=review('indirect')
    if(v.engine==='duel'&&/自动战斗|自动攻击|战术指挥/.test(tags)&&!v.codes?.includes('combo'))test=review('indirect')
  }
  return {...test,basis:test.decision==='confirm'?'联想':v.origin||v.field||'线索',note:questions[test.issue]||''}
}
export function shortlist(record,i,list){
  const evaluated=list.map(item=>({...item,proof:audit(record,i,item)}))
  const ordered=evaluated.map((item,k)=>{
    let proof=item.proof
    if(item.mode!=='dossier'&&proof.decision!=='veto'){
      const check=calibrate(record,i,item,evaluated)
      if(check.decision==='reject')proof={decision:'veto',issue:check.code,note:check.reason}
      else if(check.decision==='ask'&&check.code!=='prior-confirm'){
        proof={...proof,decision:'confirm',basis:'联想',issue:check.code,note:check.reason}
      }
    }
    const rank=i===0?(item.rank||0):i===1&&item.measurement?84:100-k*4
    return {...item,proof,priority:item.mode==='dossier'?999:rank+(proof.decision==='pass'?i===0?18:28:0)}
  }).filter(item=>item.proof.decision!=='veto')
  // A partial match must not hide a stronger action discovered by a later extractor.
  const seen=new Set()
  return ordered.sort((a,b)=>Number(b.proof.decision==='pass')-Number(a.proof.decision==='pass')||b.priority-a.priority)
    .filter(item=>{
      if(seen.has(item.key))return false
      seen.add(item.key)
      return true
    })
}
export function boundary(record,config,selection){
  const tags=[record.genre,...record.play||[]].join('、')
  if(selection?.mode==='custom')return '由你指定，未从原选中提取'
  if(config.engine==='relay')return relayGame.omits
  if(config.engine==='workshop'&&/生存/.test(tags))return '只借采集与制作，没有饥饿和生存压力'
  if(config.engine==='aim'&&/射击|FPS/.test(tags))return '只借瞄准和时机，改为拍摄目标'
  if(config.engine==='quest'&&/多人|联机|组队|在线/.test(tags))return '只借队伍选择，本局单人完成'
  if(config.engine==='quest'&&/角色扮演|角色收集|收集角色|养成/.test(tags))return '短局成长，不含长篇剧情或完整养成'
  if(config.engine==='duel'&&/角色扮演|RPG/.test(tags))return '只借回避与回应，没有装备和长线成长'
  if(config.engine==='tactics'&&/即时|实时/.test(tags))return '保留布局，实时指挥改为回合选择'
  if(config.engine==='traverse'&&/生存|开放世界|探索/.test(tags))return '只借探路，开放地图缩成一段旅程'
  if(config.engine==='sport')return '只练一个球场动作，没有完整赛制'
  if(config.engine==='story'&&/社交推理|隐藏身份/.test(tags))return '只借推理线索，省去多人发言与投票'
  return selection.proof?.note||games[config.engine].omits
}
export function artFor(selection){
  if(!selection)return '请确认画面方向'
  if(selection.look)return selection.description||selection.reason
  return {alpine:'冰蓝天光与层叠雪岭',neon:'冷色夜景与霓虹光带',ink:'黛青薄雾与远山剪影',dusk:'暖调天空与沙色远景'}[selection.world]||selection.reason
}
export function responseFor(config){
  if(config.engine==='pulse')return ({flow:'落点前后都留出容错',weight:'偏向稍晚按，连按间隔更长',snap:'短按后更快接受下一次输入'}[config.feel])+'，保留乐曲拍速'
  const {feel,engine,pattern}=config
  const index=['snap','flow','weight'].indexOf(feel)
  const rate=({think:'松键后降至约 38% 速度',watch:'松键后降至约 64% 速度',relaxed:'局内速度为常速的 82%',quick:'局内速度为常速的 112%',strike:'得分后短暂放慢约 0.12 秒'})[config.tempo]
  const move=({promise:[20,32,44],roster:[14,24,34],construct:[10,19,29],deduce:[11,18,25],dispatch:[16,24,31],logic:[14,20,27],deck:[14,23,31],tactics:[11,17,24],workshop:[15,23,32],merge:[11,18,25],circuit:[11,18,25],collect:[11,18,25],settle:[15,23,31],idle:[14,22,31]})[engine]
  const details={
    expedition:['按下很快游开，松手很快停下','速度逐渐升降，松手后慢慢停住','松手后还会滑行，要提前转向'],
    story:['按下立即生效','约 67 毫秒内可改口','约 167 毫秒内可改口'],
    duel:['换台利落，可较快再次行动','起跳和落地间隔适中','腾空较久，换台要提前'],
    stealth:['每格很快迈完','每格平稳移动','跨格稍慢，留意灯光变化'],
    jump:['空中很快转向','空中逐渐提速','空中提速慢，松手后有余势'],
    aim:['松手时取景框很快停下','取景框逐渐停下','松手后取景框多滑一段'],
    sport:pattern==='switch'?['横移很快收住','球员逐渐停步','球员须提前收力']:['松键后准线迅速停下','准线逐渐减速','方向改变有余势']
  }
  const what=engine==='relay'?relayResponse(config):move?'轻点移动一次，按住约 '+Math.round(move[index]*1000/60)+' 毫秒开始连移':details[engine]?.[index]||describeResponse(config)
  return what+(rate?'。'+rate:'')
}

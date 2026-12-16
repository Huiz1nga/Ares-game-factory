// The workbench supplies its own first-role offers. This module neither searches
// the catalogue nor returns a new selection, ranking, proof or recipe.
import {describeMechanism} from './index.mjs'

// Treat close variations conservatively when deciding whether to ask a second question.
// Sharing a group here does not mean the underlying scenes are identical.
const sameStep = [
  'drive.sweep drive.switch drive.pulse',
  'jump.sweep jump.switch jump.pulse',
  'fly.sweep fly.switch fly.pulse',
  'traverse.sweep traverse.switch traverse.pulse',
  'survive.sweep survive.switch survive.pulse',
  'duel.sweep duel.pulse',
  'stealth.sweep stealth.pulse',
  'aim.sweep aim.switch',
  'workshop.sweep workshop.pulse',
  'sport.sweep sport.pulse',
  'settle.sweep settle.pulse',
  'deduce.sweep deduce.switch'
].map(group=>group.split(' '))
function different(a,b) {
  return a!==b && !sameStep.some(g=>g.includes(a)&&g.includes(b))
}

// These are conditional requests the author could make. A missing capability
// is shown only if there is a relevant category, never as a playable option.
const gaps=[
  [/^(节奏|音乐|音游|节拍|节奏平台跳跃|音乐节奏|节奏动作|节奏游戏|音乐游戏)$/, /平台|跑跳|节拍动作|节奏动作|格斗|清版动作/,'跟着音乐踩准拍点改变动作效果','音乐接拍与角色动作分开，不能合成一局'],
  [/驾驶|越野|赛车|车辆模拟/,/开放世界|越野|自由驾驶|探索/,'亲自驾驶时选择不同岔路','当前没有边开车边自己选路的关卡'],
  [/双人|合作|多人/,/搬运|推拉|合力搬|协作推|抬起/,'两个人共同搬动物件过关','没有两套独立操作，不能一起搬同一件物品'],
  [/组牌|卡牌|牌组/,/建造|城市营造|基地建设/,'靠打出手里的牌建造城镇','选牌和建城分开，手牌不能决定建筑'],
  [/自由建造|基地建造|基地建设|建造|搭建/,/沙盒|生存|制作|装饰|自由建造|搭建/,'用材料逐块搭出自己想要的形状','没有采集材料后逐块搭建的过程'],
  [/调查|推理|悬疑|密室逃脱/,/调查|场景解谜|隐藏物体|证据|线索|搜证|取证/,'去不同地点取证再回来核对','不能把各处找到的证物带回去互证'],
  [/生存|探险|野外探索|探索生存/,/制作|采集|搜集物资|资源管理|回营|撤离/,'带着物资决定继续探索还是撤回','没有携带收获返程入库的过程'],
  [/平台解谜|跑酷|平台游戏/,/机关|踏板|开关/,'跳到踏板上改变后面的通路','跳跃和踩板开桥分开，不能跳着开路'],
  [/装备|掉落|刷宝|制装/,/成长|角色扮演|刷宝|制装|升级/,'用这一趟的收获改变下次的能力','不能把装备带到下一局继续培养'],
  [/即时战略|即时战术/,null,'同时指挥多队实时移动和交接','不能在地图上实时调动多支队伍'],
  [/双人|多人|组队|合作|玩家对战|联机/,null,'让朋友一起操作或和我对局','这局只供单人操作，不能联机或同屏对战'],
  [/开放世界|自由探索/,null,'离开固定路线自由探索大片地图','只有短关卡，不能自由穿行开放世界']
]
function missing(row) {
  const terms=[row.genre,...(Array.isArray(row.tags)?row.tags:[])]
    .filter(t=>typeof t==='string'&&t.length<=32)
  if(terms.some(t=>/不支持|不能|没有|非合作|无多人|非多人|非节奏|非驾驶|无须|无需|缺乏|取消|移除|禁止|无法|仅限|仅单人|不含|无联机|已停运/.test(t)))return null
  const has=re=>terms.some(t=>!/^无|^非|^不|^没/.test(t)&&re.test(t))
  const hit=gaps.find(([a,b])=>has(a)&&(!b||has(b)))
  return hit?{verb:hit[2],limit:hit[3],supported:false}:null
}
function option(v) {
  const contract=describeMechanism(v)
  const decision=v?.proof?.decision
  if (!contract||!['pass','confirm'].includes(decision)) return null
  const key=v.engine+'.'+v.pattern
  if (key!==v.key || !['dossier','rule'].includes(v.mode) || !['editorial','strong','partial'].includes(v.confidence))return null
  return {key,...contract,decision,confidence:v.confidence,mode:v.mode,
    note:decision==='confirm'?'仅作创作想法，仍需你确认':'只借这一步，请核对取舍'}
}

// Optional selectedKey anchors a specific existing choice. A stale key fails closed.
// gap has no key. It must never be sent to the compiler as a candidate.
export function askPriority(row,selectedKey) {
  const list=row?.available?.[0]
  if(!Array.isArray(list)||!list.length)return null
  const chosen=selectedKey===undefined?list[0]:list.find(v=>v?.key===selectedKey)
  const first=option(chosen)
  if(!first)return null
  let other=null
  for(const candidate of list){
    const o=option(candidate)
    if(o&&different(first.key,o.key)){other=o;break}
  }
  const options=other?[first,other]:[first]
  const gap=missing(row)
  if(!other&&!gap)return null
  // Returning from a dive is playable. Persistent storage between runs is not.
  if(gap?.verb==='带着物资决定继续探索还是撤回'&&options.some(o=>o.key.startsWith('expedition.'))){
    gap.verb='把这趟带回的物资留到下一局'
    gap.limit='本局能回船卸货，下一局不保留库存'
  }
  return {question:'你最在意的是哪一步？',options,gap,
    notice:'每次只选一步试玩。都不合适时可以保留原选择。'}
}

// 独立的合成轨迹分析器。无 DOM、存储、网络、计时器和外部依赖。
const valid = (ok, name) => { if (!ok) throw new RangeError(name) }
const within = (v, lo, hi, name) => {
  valid(Number.isFinite(v) && v >= lo && v <= hi, name)
  return v
}
const count = (v, lo, hi, name) => {
  valid(Number.isSafeInteger(v), name)
  return within(v, lo, hi, name)
}
const key = v => valid(typeof v === 'string' && !!v.trim(), '标识')
const scale = hz => count(hz, 30, 240, '每秒步数')
const flags = xs => {
  valid(Array.isArray(xs), '轨迹')
  return xs.map(x => {
    valid(typeof x === 'boolean', '布尔量')
    return x
  })
}

// 01. 分离“连续轴曲线”和“轴转数字按钮”，不能串联套用两个死区。
export function analog(value, dead=0.15, bend=0) {
  within(value,-1,1,'轴值')
  within(dead,0,0.95,'死区')
  within(bend,0,1,'曲线系数')
  if (Math.abs(value)<=dead) return 0
  const t=(Math.abs(value)-dead)/(1-dead)
  return Math.sign(value)*t*(1-bend*(1-t))
}

export function edges(trace, engage=0.32, release=0.20) {
  within(engage,0,0.99,'启动')
  within(release,0,engage,'释放')
  let dir=0, presses=0, releases=0
  const directions=trace.map(sample=>{
    within(sample,-1,1,'轴值')
    const next=Math.abs(sample)>(Math.sign(sample)===dir ? release : engage) ? Math.sign(sample) : 0
    if (next!==dir) {
      if (dir) releases++
      if (next) presses++
    }
    return dir=next
  })
  return {directions,presses,releases}
}

// 02. 一个触点只拥有一个动作。外壳应在滑出或失焦时主动转成释放。
export function touches(events, perPointer=true) {
  const bindings=new Map(), legacy=new Set()
  return events.map(({kind,id,button})=>{
    valid(['down','up','exit','cancel','blur'].includes(kind),'事件')
    if (kind==='blur') {
      bindings.clear()
      legacy.clear()
    } else {
      count(id,0,2147483647,'指针')
      if (kind==='down') {
        key(button)
        if (bindings.has(id)) legacy.delete(bindings.get(id))
        bindings.set(id,button)
        legacy.add(button)
      } else if (bindings.has(id) && (button===undefined || bindings.get(id)===button)) {
        legacy.delete(bindings.get(id))
        bindings.delete(id)
      }
    }
    return [...(perPointer ? new Set(bindings.values()) : legacy)].sort()
  })
}

// 03. 单位为 rad。直接对照用 null，正限速单位 rad/s。
export function wheel(commands, {hz=60, stop=0.4, rate=2.5}={}) {
  scale(hz)
  within(stop,0.01,Math.PI,'转角极限')
  if (rate!==null) within(rate,0.01,20,'追随速率')
  let angle=0
  return commands.map(command=>{
    const target=within(command,-1,1,'目标幅度')*stop
    const gap=target-angle
    if (rate===null || Math.abs(gap)<=rate/hz+1e-12) return angle=target
    return angle+=Math.sign(gap)*rate/hz
  })
}

// 04. 每个落地周期获得一次许可。只接受上升沿，缓存有效区间为闭开区间。
export function jumps(frames, {hz=60,earlyMs=100,lateMs=120}={}) {
  scale(hz)
  within(earlyMs,0,300,'预按毫秒')
  within(lateMs,0,300,'离地毫秒')
  let held=false, ground=false, can=false, departed=-Infinity, queued=-Infinity
  const hits=[]
  frames.forEach(({down,on},i)=>{
    flags([down,on])
    if (on && !ground) can=true
    if (!on && ground) departed=i
    if (down && !held) queued=i
    const fresh=queued===i || (i-queued)*1000<earlyMs*hz
    const support=on || (i-departed)*1000<lateMs*hz
    if (fresh && can && support) {
      hits.push({tick:i,press:queued,via:!on?'late':queued===i?'direct':'early'})
      queued=-Infinity
      can=false
    }
    held=down
    ground=on
  })
  return hits
}

// 05. 仅过滤声光提示。接触判断使用米和米每秒，不可回写碰撞。
export function cues(samples, {enter=[0.03,0.45],stay=[0.05,0.8],hold=2}={}) {
  count(hold,1,8,'连续样本')
  for (let k=0;k<2;k++) {
    within(enter[k],0,10,'入阈')
    within(stay[k],enter[k],10,'出阈')
  }
  let live=false,run=0
  const ticks=[]
  samples.forEach(([height,speed],i)=>{
    valid(Number.isFinite(height) && Number.isFinite(speed) && speed>=0,'高度/速率')
    const [h,v]=live ? stay : enter
    if (height<h && speed<v) {
      if (!live && ++run>=hold) { ticks.push(i); live=true }
    } else { run=0; live=false }
  })
  return ticks
}

// 06. 只对同一轮、同一倍率汇总，每类物品独立记账。
export function yieldsFor(drops, permille=1100, carry=true) {
  count(permille,0,10000,'千分倍率')
  const book=new Map()
  for (const {item,amount} of drops) {
    key(item)
    count(amount,0,1e8,'件数')
    const row=book.get(item) || {total:0,remainder:0}
    const scaled=amount*permille+row.remainder
    row.total+=Math.floor(scaled/1000)
    valid(Number.isSafeInteger(row.total),'总量过大')
    row.remainder=carry ? scaled%1000 : 0
    book.set(item,row)
  }
  return Object.fromEntries(book)
}

// 07. 只在首手无可支付牌时，用余堆第一张可支付牌换走手中最后一张。
export function deal(cards, size=3, budget=3, reserve=true) {
  count(size,1,cards.length,'手牌量')
  count(budget,0,1e6,'预算')
  const ids=new Set()
  for (const c of cards) {
    key(c.id)
    valid(!ids.has(c.id),'牌实例重复')
    ids.add(c.id)
    count(c.cost,0,1e6,'费用')
  }
  const deck=cards.slice()
  const at=deck.findIndex(c=>c.cost<=budget)
  const swapped=reserve && at>=size
  if (swapped) [deck[size-1],deck[at]]=[deck[at],deck[size-1]]
  return {hand:deck.slice(0,size),pile:deck.slice(size),swapped,affordable:at>=0 && (at<size || swapped)}
}

// 08. 一行代表一个独立作者的一次完整机会，已由主持人去重。无身份或文本。
// 若窗口内存在多次启动，由主持人只编码首次手动尝试，保留未操作的分母。
export function replay(rows, windowSec=30) {
  within(windowSec,1,300,'观测窗')
  const tally={eligible:0,incomplete:0,manual:0,acted:0,same:0,branch:0,other:0,kept:0,assisted:0}
  for (const {complete, attempt} of rows) {
    flags([complete])
    if (!complete) { tally.incomplete++; continue }
    tally.eligible++
    if (attempt==null) continue
    const {at,manual,assisted,decisions,seedSame,rulesSame,savedCopy}=attempt
    flags([manual,assisted,seedSame,rulesSame,savedCopy])
    within(at,0,86400,'首次启动秒')
    count(decisions,0,1e6,'窗口内有效输入数')
    if (!manual || at>windowSec) continue
    tally.manual++
    if (assisted) { tally.assisted++; continue }
    if (!decisions) continue
    tally.acted++
    if (!rulesSame && seedSame) {
      tally.branch++
      if (savedCopy) tally.kept++
    } else if (rulesSame && seedSame) tally.same++
    else tally.other++
  }
  return {...tally,rate:tally.eligible ? tally.acted/tally.eligible : null}
}

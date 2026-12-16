import {source} from './source.mjs'

// One decision at a time. No destinations, correct moves or generated
// boards are inferred from the seed, role assignment or requested title.
export function decisionFor(c){
  if(!source(c))return null
  const lines=c.engine==='construct'?{
    sweep:['主桥留不留？','留着接支路。','旧桥占板，拆改会取消待发。','送达后拆桥，从新码头起步。'],
    switch:['旧草地拆多少？','转一转图样，复用旧地。','多连一格也不合图，孤岛仍占材料。','拆掉多余的草地，绕花心重拼。'],
    pulse:['池塘靠礁围吗？','借礁石挡水，少用堤石。','礁石挪不动，可能围不够格。','往另一边扩，再填掉多出的水格。']
  }[c.pattern]:{
    sweep:['第一趟去多深？','带浅贝回船，先扩一格包。','只得一珠，还要再跑。','深贝两珠占两格，负重大、更耗氧。'],
    switch:['先寄存还是一次带齐？','先交一色，补氧再取另一色。','单色只寄存，不计分。','一次带齐日月，留足返程氧气。'],
    pulse:['闭贝要不要等？','先游到旁边的水里，等亮再采得两珠。','等潮耗氧，水流也会推你走。','直接撬只得一珠，还额外耗氧。']
  }[c.pattern]
  const [prompt,move,cost,alternative]=lines
  return {prompt,move,cost,alternative}
}

// Optional secondary line. Empty means keep the original HUD untouched.
// Avoid using event alone for expedition: it remains set after its toast.
export function feedbackFor(c,s){
  if(!source(c)||s?.engine!==c.engine||s.pattern!==c.pattern||s.status!=='playing'||
    (s.mode!=null&&s.mode!=='playing'))return ''
  for(const key of ['world','seed','difficulty','target','feel'])if(c[key]!=null&&s[key]!==c[key])return ''
  if(c.engine==='construct'){
    if(s.remaining!==0)return ''
    if(Number.isInteger(s.armed)&&s.armed>=0&&s.armed===s.selected){
      const fix=c.pattern==='sweep'?'横竖接通旗子或码头':c.pattern==='switch'?'对准花心，只算相连的草地':
        s.openSea?'先封住通往外海的缺口':'连花一起数水格，拆填调整'
      return '再按扣心。'+fix+'。'
    }
    if(s.pickup>=0&&s.pickup!=null)return '选发光码头发货。拆改会取消。'
    if(s.ready?.length)return c.pattern==='sweep'?'先选礼屋，再选带勾码头。':'花心亮了，选它送礼。'
    if(s.stock===0)return '材料用完，拆一格就能再搭。'
    return ''
  }
  if(s.dock>0&&s.dock<s.unloadFrames)return '金环未满就离船，货还在，要重等。'
  if(s.event==='rescue'&&s.hint===s.message&&s.message)return '缺氧扣 4 秒，随身货落回原处。'
  if(s.atCamp===false&&Number.isFinite(s.air)&&s.air<2.6)
    return s.vents?.some(v=>v.used===false)?'氧少，回船或找没用过的气泉。':'氧少，回灯船补氧。'
  if(s.load>0&&s.load===s.capacity)return '背包已满，回船等金环合拢。'
  if(s.near>=0&&s.near!=null&&Array.isArray(s.sites)){
    const p=s.sites.find(v=>v.id===s.near&&v.state==='ready')
    if(p&&s.load+p.mass>s.capacity)return '剩余格数不够，先回船卸货。'
    if(p?.shut&&c.pattern==='pulse'&&Number.isFinite(p.cost))return '闭贝只值一珠，另耗 '+p.cost+' 秒氧。'
  }
  if(c.pattern==='switch'&&s.load===0){
    if(s.stock?.sun>0&&s.stock?.moon===0)return '日贝已寄存，取月贝补成一对。'
    if(s.stock?.moon>0&&s.stock?.sun===0)return '月贝已寄存，取日贝补成一对。'
  }
  return ''
}

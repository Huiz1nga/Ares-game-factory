// The first timestamp is a committed simulation step, not the end of the animation.
// A dropped item, error message or time loss alone must never satisfy this function.
const changed=(a,b)=>a.length!==b.length||a.some((v,i)=>v!==b[i])
export function signal(c,b,s){
  // A terminal miss can rotate the window, but there is no next action.
  if(s.status==='lost')return null
  const scored=s.score>b.score
  switch(c.engine){
    case 'traverse':if(s.visited>b.visited)return '蓝泉实际补油';break
    case 'survive':if(s.gold>b.gold)return '拾盾并扩大吸收范围'
      if(s.wind>b.wind)return '提速并缩短闪避冷却'
      if(s.dodges>b.dodges)return '主动闪过追兵'
      break
    case 'circuit':
      if(s.tiles.some((t,i)=>t.power&&!b.tiles[i].power))return '接通新格'
      if(s.moves>b.moves&&s.tiles.some((t,i)=>t.ports!==b.tiles[i].ports))return '线路改变并花步'
      break
    case 'story':
      if(['fox','owl','oil','rope'].some(k=>s.committed[k]!==b.committed[k]))return '收下回信，物资或人心已变'
      break
    case 'workshop':if(s.picked>b.picked&&s.raw>b.raw)return '原料入库，可加工';break
    case 'tactics':if(s.lamps.length>b.lamps.length)return '布灯占用灯位'
      if(s.land.length>b.land.length)return '铺出领地'
      break
    case 'deck':if(s.generated>b.generated)return '打牌产光'
      if(s.recovered>b.recovered&&s.energy>b.energy)return '补能并换手牌'
      break
    case 'collect':if(s.hp===b.hp&&changed(s.board,b.board))
      return c.pattern==='sweep'?'摆件已放好':c.pattern==='switch'?'摆件实际换位':'一对同款入册'
      break
    case 'duel':if(s.dodges>b.dodges)return '避开一轮，蓄能生效';break
    case 'pulse':if(s.hits>b.hits)return '命中一音，累计入组';break
    case 'stealth':if(s.pads.some(v=>v.marked))return '盖印并更新重返位置';break
    case 'quest':if(s.phase==='run'&&s.mission){
      if(s.experience<b.experience&&s.charges>b.charges)return '花经验学双收'
      if(s.team.length>b.team.length)return '新伙伴加入'
      if(s.mission.decision==='fruit'||s.mission.decision==='star')return '接单锁定星果要求'
    }break
    case 'idle':
      if(s.invested>b.invested&&(s.quarry>b.quarry||s.furnace>b.furnace))return '花钱升级生产设备'
      if(s.charge>b.charge)return '手动蓄力'
      if(s.bursts>b.bursts)return '触发爆发'
      break
    case 'merge':if(s.moves>b.moves&&changed(s.board,b.board))return c.pattern==='switch'?'合并后盘面升级':'果子消除';break
    case 'settle':if(s.placed>b.placed&&changed(s.tiles,b.tiles))return '花材料建成首栋';break
    case 'logic':if(s.lit.length>b.lit.length)return '点亮机关'
      if(changed(s.boxes,b.boxes))return '推箱改变格局'
      break
    case 'dispatch':
      // Wait for actual work, stock, or the required number docked. Never count a cursor or an ETA.
      if(c.pattern==='switch'&&s.stock.some((x,i)=>x>b.stock[i]))return '首批物料入库'
      if(c.pattern==='sweep'&&s.lanes.some(v=>v.work>0&&v.workers===v.need&&v.assigned===v.need))return '艇数到齐开始搬货'
      if(c.pattern==='pulse'&&s.window&&s.lanes[s.window.id].workers===s.window.need)return '本班所需艇已到站'
      break
    case 'construct':if(s.built.length>b.built.length&&s.stock<b.stock)return '铺一块并扣材料';break
    case 'expedition':if(s.load>b.load&&s.cargo.length>b.cargo.length)return '入包占格，可回船';break
    case 'deduce':if(s.proof.some(v=>v>=0)&&s.errors===b.errors)return '一条线索核对成立';break
  }
  if(!scored)return null
  return ({drive:'驶过首门',jump:'摘到星印',fly:'穿过圆环',stealth:'投信成功',sport:'球落点达标',aim:'完成拍摄',
    tactics:'拦截计分',collect:'搭配成立'})[c.engine]||'完成计分事件'
}

// Evidence only. Context such as fuel or health helps interpret the event but
// cannot on its own produce a pass. All details are public snapshot properties.
export function facts(c,s){
  const take=(...keys)=>Object.fromEntries(keys.map(k=>[k,s[k]]))
  function more(){
    switch(c.engine){
      case 'drive':return take('offRoad','reason')
      case 'jump':return take('landings','platform','grounded')
      case 'fly':return take('misses','gateIndex')
      case 'traverse':return {...take('visited','fuel','capacity','travel','speed'),branch:s.branches[0]}
      case 'survive':return take('gold','wind','hp','shield','speed','radius','blocks','recharge','dodges','hits')
      case 'circuit':return {moves:s.moves,powered:s.tiles.filter(v=>v.power).length,ports:s.tiles.map(v=>v.ports)}
      case 'story':return take('committed','phase','clues','verdict')
      case 'workshop':return take('rawName','goodName','raw','goods','coins','available','level','picked','produced','shipped','rejected','penalty','rawLimit')
      case 'tactics':return take('land','lamps','hp')
      case 'deck':return take('energy','light','generated','recovered','spent','chain','resting')
      case 'collect':return take('board','decor','hp','done')
      case 'duel':return take('dodges','charge','hp','misses')
      case 'pulse':return take('hits','phrase','misses','lives')
      case 'stealth':return {stamps:s.pads.filter(p=>p.marked).length,...take('anchor','lives','exposed')}
      case 'quest':return {...take('mission','charges','experience','stamina','stars','fruits'),active:s.active.map(p=>p.trait)}
      case 'idle':return take('charge','quarry','furnace','capacity','bursts','invested','coins','ore','crystals','passive')
      case 'sport':return take('shots','hp','last')
      case 'merge':return take('board','moves','cleared','earned')
      case 'settle':return take('tiles','money','power','ore','output','population')
      case 'logic':return take('lit','boxes','remaining')
      case 'dispatch':return {stock:s.stock,lives:s.lives,misses:s.misses,workers:s.lanes.map(v=>v.workers),assigned:s.lanes.map(v=>v.assigned),work:s.lanes.map(v=>v.work),need:s.lanes.map(v=>v.need),window:s.window?.id}
      case 'construct':return take('built','stock','ready','lives')
      case 'expedition':return {load:s.load,stock:s.stock,cargo:s.cargo.map(x=>x.kind),air:s.air}
      case 'deduce':return take('proof','lives','errors')
      case 'aim':return take('misses','clicks','streak')
      default:throw Error(c.engine)
    }
  }
  return {status:s.status,score:s.score,...more()}
}


// observedEffect also describes misses, previews and passive losses. Guard the
// smaller "material feedback" claim using changes to the actual public state.
import {observedEffect} from '../../studio/forge/observed-effects/index.mjs'

const different=(a,b)=>a.length!==b.length||b.some((v,i)=>v!==a[i])
function commitment(c,a,b){
  const up=k=>b[k]>a[k]
  if(b.status==='lost')return ''
  if(up('score'))return '分数增加'
  switch(c.engine){
    case 'relay':
      if(c.pattern==='sweep')return (up('opens')||b.open.some((v,i)=>v&&!a.open[i]))&&'为搭档开桥'
      if(c.pattern==='switch')return up('passes')?'交灯成功':!a.canPass&&b.canPass&&'已到交灯位置'
      return up('strokes')?'接住一桨':up('rests')&&up('energy')&&'休息恢复体力'
    case 'workshop':return up('picked')||up('produced')||up('level')?'工坊库存或产能改变':''
    case 'idle':return (up('charge')||up('bursts')||up('sold')||up('invested'))&&'主动调整生产'
    case 'quest':
      if(b.team.length>a.team.length)return '新增队友'
      if(up('fruits')||up('stars'))return '取得星果'
      if(a.phase==='contract'&&b.phase==='run'&&b.mission)return '承接委托'
      return a.phase==='supply'&&(up('stamina')||up('charges'))&&'获得补给或技能'
    case 'traverse':return up('visited')&&'蓝泉补油'
    case 'survive':case 'duel':return up('dodges')&&'主动避开'
    case 'pulse':return up('hits')&&'命中一拍'
    case 'circuit':return up('moves')&&b.tiles.some((v,i)=>v.ports!==a.tiles[i].ports||v.power&&!a.tiles[i].power)&&'线路已改变'
    case 'tactics':return b.land.length>a.land.length?'领地扩大':b.lamps.length>a.lamps.length&&'完成布灯'
    case 'deck':return up('generated')||up('recovered')&&up('energy')?'产光或补能':''
    case 'collect':return a.hp===b.hp&&different(a.board,b.board)&&'摆件位置改变'
    case 'stealth':return b.pads.some((p,i)=>p.marked&&!a.pads[i].marked)&&'获得印记'
    case 'merge':return up('moves')&&different(a.board,b.board)&&'消除或合并完成'
    case 'settle':return up('placed')&&different(a.tiles,b.tiles)&&'建筑落成'
    case 'logic':return up('turn')&&different(a.boxes,b.boxes)&&'箱子被推动'
    case 'construct':return b.built.length>a.built.length&&b.stock<a.stock&&'放置材料'
    case 'expedition':return up('load')&&b.cargo.length>a.cargo.length&&'采集入包'
    case 'deduce':return b.errors===a.errors&&b.proof.some((v,i)=>v>=0&&a.proof[i]<0)&&'核对一条证据'
    case 'dispatch':
      if(c.pattern==='switch')return b.stock.some((v,i)=>v>a.stock[i])&&'首批物料入库'
      if(c.pattern==='pulse')return b.misses===a.misses&&b.window&&
        b.lanes[b.window.id].workers===b.window.need&&'本班所需艇到站'
      return b.lanes.some(v=>v.work>0&&v.workers===v.need&&v.assigned===v.need)&&'配齐飞艇开始搬运'
    default:return ''
  }
}

export function feedback(c,prev,next,idlePrev,idleNext){
  const effect=commitment(c,prev,next)
  if(!effect||commitment(c,idlePrev,idleNext))return ''
  if(next.score>prev.score&&next.score<=idleNext.score)return ''
  // A dispatch can only have work in progress after landing. An ETA or an
  // unchanged stock balance is insufficient. Keep the exact condition visible.
  if(c.engine==='dispatch'&&next.score===prev.score)return effect
  return observedEffect(c,prev,next)||effect
}

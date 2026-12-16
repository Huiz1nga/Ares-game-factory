// 原创小算例，只测试公开观察所启发的离散边界。
export const experiments=Object.freeze({
  move:{source:'regimes/reg-stick',title:'移动时别让另一根手指打断',control:'摇杆推离中心',values:[11,12,13],unit:'%',start:12,
    text:'甲指推动，乙指松手，最后取消甲指。只改推离中心的比例。',note:'原场景要求幅度严格超过 0.12。这里按整百分比模拟两个触点，未测手机硬件。'},
  turn:{source:'scale/turn-quota',title:'什么时候轮到下一位？',control:'每人最多行动',values:[2,3,4],unit:' 次',start:3,
    text:'甲先申请结束，再做一次无效动作，然后合法移动两次。只改行动上限。',note:'最少 1 步和上限 2–4 步是本地设定。只计合法行动，原理来自最少和最多动作两个条件。'},
  order:{source:'scale/market-lot',title:'整单能卖，还是要拒绝？',control:'顾客现有需求',values:[4,5,6],unit:' 点',start:4,
    text:'库存 20 件，余额 0 币。一次交 20 件，每件 2 币，整单消耗 5 点需求。',note:'沿用一档已记录的整单参数。本地要求不足时全部不动，不涉及拆单、并发或退款。'}
})
for(const ex of Object.values(experiments)){Object.freeze(ex.values);Object.freeze(ex)}
export function probe(id,value){
  if(!Object.hasOwn(experiments,id)||!experiments[id].values.includes(value))throw new TypeError('无此对照条件')
  if(id==='move'){
    let owner=1
    const active=()=>owner===1&&value>12
    const end=pid=>{if(owner===pid)owner=0}
    const began=active();end(2)
    const held=active();end(1)
    return {began,held,cleared:!active(),summary:(began?'已移动':'未启动')+' → '+(held?'乙松开后继续':'保持静止')+' → 甲取消后停止'}
  }
  if(id==='turn'){
    let player='甲',count=0,skipped=0
    for(const event of ['结束','无效','走','走']){
      if(event==='无效'||(event==='结束'&&count<1)){skipped++;continue}
      if(event==='走')count++
      if(event==='结束'||count>=value){
        player=player==='甲'?'乙':'甲'
        count=0
      }
    }
    return {player,count,skipped,canPass:count>=1,summary:'前两次不计步 → '+(player==='乙'?'自动交给乙':'甲可继续，也可交棒')}
  }
  let stock=20,demand=value,coins=0
  const accepted=stock>=20&&demand>=5
  if(accepted){stock-=20;demand-=5;coins+=40}
  return {stock,demand,coins,accepted,summary:(accepted?'成交':'拒单')+' · 余 '+stock+' 件 / '+demand+' 点需求 / '+coins+' 币'}
}

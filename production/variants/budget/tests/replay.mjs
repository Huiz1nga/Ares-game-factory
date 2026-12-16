// 仅在验证与示范中使用。所有决策只读公开库存、空地、邻接关系和订单。
const empty=()=>({left:false,right:false,up:false,down:false,action:false})
function juice(s,loose){
  if(s.goods)return [2,'action']
  if(!loose&&s.upgrade.available)return [3,'action']
  const need=s.recipe*(s.level?2:1)
  if(s.raw>=need)return [1,'action']
  if(!s.regrow)return [0,'action']
}
function townPlan(s,style){
  const open=s.tiles.flatMap((t,i)=>t==='empty'?[i]:[])
  const near=(i,j)=>Math.abs(i%s.cols-j%s.cols)+Math.abs(Math.floor(i/s.cols)-Math.floor(j/s.cols))===1
  const plan=[]
  for(const tower of open){
    const lots=open.filter(i=>near(i,tower))
    const homes=Math.ceil(s.target/2)
    for(let mask=1;mask<1<<lots.length;mask++){
      const units=lots.filter((_,i)=>mask&1<<i)
      if(units.length!==homes)continue
      const sites=open.filter(i=>i!==tower&&!units.includes(i)&&units.some(j=>near(i,j)))
      for(let bits=1;bits<1<<sites.length;bits++){
        const parks=sites.filter((_,i)=>bits&1<<i)
        const good=units.filter(i=>parks.some(j=>near(i,j)))
        const cost=1+parks.length+3*homes-2*good.length
        if(good.length+homes<s.target||cost>s.target+2||2+2*homes+parks.length>s.money)continue
        plan.push({tower,parks,units,cost})
      }
    }
  }
  plan.sort((a,b)=>a.cost-b.cost||a.parks.length-b.parks.length)
  const chosen=style==='reserve'?plan.at(-1):plan[0]
  if(!chosen)throw Error('没有找到能供水的住宅组')
  const {tower,parks,units}=chosen
  const woods=parks.map(i=>[i,'park']),houses=units.map(i=>[i,'home'])
  return [[tower,'water'],...(style==='loose'?[...houses,...woods]:[...woods,...houses])]
}
function supply(s,style){
  const [a,b,box]=s.lanes
  if(s.available)return [a.assigned?1:0,'action']
  if(!box.assigned){
    const enough=s.stock.every((n,j)=>n>=s.order[j])
    const full=s.stock.every(n=>n===s.capacity)
    if(enough&&(full||style==='loose'||s.target-s.score===1))return [2,'down']
    return
  }
  const busy=a.assigned?0:1,idle=1-busy
  const enough=s.stock[idle]>=s.order[idle]
  const missingSoon=s.nextOrder&&s.stock[idle]<s.order[idle]+s.nextOrder[idle]
  if((!enough||missingSoon)&&s.stock[busy]===s.capacity)return [idle,'down']
}
export function makeDriver(c,style='save'){
  let next=0,plan,last=-1
  return (s,tick)=>{
    const k=empty()
    if(!tick||tick<=last){next=10;plan=null}
    last=tick
    if(s.status!=='playing'||s.move||s.pending||tick<next)return k
    const press=key=>{next=tick+10;k[key]=true;return k}
    if(c.engine==='settle'){
      plan??=townPlan(s,style)
      const [i,kind]=plan[s.placed]
      if(s.phase==='map'){
        const dx=i%s.cols-s.cursor%s.cols,dy=Math.floor(i/s.cols)-Math.floor(s.cursor/s.cols)
        return press(dx>0?'right':dx<0?'left':dy>0?'down':dy<0?'up':'action')
      }
      const n=s.options.length,dir=(s.options.indexOf(kind)-s.tool+n)%n
      return press(!dir?'action':dir===1?'down':'up')
    }
    const move=c.engine==='workshop'?juice(s,style==='loose'):supply(s,style)
    if(!move)return k
    const count=c.engine==='workshop'?4:3
    if(s.selected===move[0])return press(move[1])
    return press((move[0]-s.selected+count)%count===count-1?'left':'right')
  }
}

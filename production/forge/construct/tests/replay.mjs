// A public-board builder for independent tests, not imported by the game.
// Plans are recomputed at every new delivery. No seed, saved tape or next pin.
const x=i=>i%7,y=i=>Math.floor(i/7)
const adj=i=>[i-1,i+1,i-7,i+7].filter(j=>j>=0&&j<35&&Math.abs(x(i)-x(j))<2)
const rim=lake=>[...new Set(lake.flatMap(adj))].filter(i=>!lake.includes(i))
function proposals(s){
  const options=[]
  function propose(goal,build,water=[]){
    const required=build.filter(j=>j!==goal&&!s.rocks.includes(j))
    const add=required.filter(id=>!s.built.includes(id))
    const scrap=s.built.filter(id=>!required.includes(id))
    const clear=scrap.filter(i=>water.includes(i))
    for(const i of scrap)if(s.stock+clear.length<add.length&&!clear.includes(i))clear.push(i)
    if(required.length<=s.capacity)options.push([...clear,...add,goal])
  }
  if(s.pattern==='sweep'){
    const work=[s.home,...s.docks].map(i=>[i])
    const seen=new Set(work.flat())
    for(const path of work)for(const p of adj(path.at(-1))){
      if(seen.has(p)||s.grid[p]==='rock')continue
      seen.add(p)
      if(s.grid[p]==='goal')propose(p,path.slice(1))
      else work.push([...path,p])
    }
  }else if(s.pattern==='switch'){
    let shape=s.shape
    for(let k=0;k<4;k++){
      const cells=shape.map(([a,b])=>[x(s.pin)+a,y(s.pin)+b])
      const ids=cells.map(([a,b])=>a+b*7)
      if(cells.every(([a,b])=>a>=0&&a<7&&b>=0&&b<5)&&!ids.some(i=>s.rocks.includes(i))){
        propose(s.pin,ids,rim(ids))
      }
      shape=shape.map(([a,b])=>[b,-a])
    }
  }else{
    function expand(ids){
      const wall=rim(ids)
      if(ids.length===s.quota)return propose(s.pin,wall,ids)
      for(const i of wall)if(x(i)>0&&x(i)<6&&y(i)>0&&y(i)<4&&s.grid[i]!=='rock')expand([...ids,i])
    }
    expand([s.pin])
  }
  return options
}
export function plan(s){
  if(s.pickup>=0)return [s.origins[0]]
  if(s.ready.length)return [s.ready[0]]
  const pick=proposals(s).sort((a,b)=>a.length-b.length)[0]
  if(!pick)throw Error('No plan on '+s.pattern+' at stage '+s.score)
  return pick
}
export function toward(from,to){
  return from===to?'action':x(from)<x(to)?'right':x(from)>x(to)?'left':from<to?'down':'up'
}
export function makeDriver(config){
  if(config.engine!=='construct')throw Error('需要礼岛配置')
  let queue=[],last=-1,goal=-1,next=0
  return (s,tick)=>{
    if(s.tick<=last){queue=[];next=0}
    last=s.tick
    if(s.status!=='playing'||s.remaining||s.held||s.tick<next)return {}
    if(!queue.length||goal!==s.score){queue=plan(s);goal=s.score}
    const key=toward(s.selected,queue[0])
    if(key==='action')queue.shift()
    next=s.tick+(key==='action'?9:6)
    return {[key]:true}
  }
}

import assert from 'node:assert/strict'
import {neighbors} from './desk.mjs'

function collect(c,d,b){
  const start=d.s,m=()=>({hp:d.s.hp,turns:d.s.turn,event:d.s.event})
  if(c.pattern==='sweep'){
    const owner=start.request.at
    const first=owner%start.cols+start.cols
    const side=neighbors(start,owner).find(i=>i!==first&&start.available.includes(i))
    d.pick(first)
    d.mark('placed',{...m(),cell:d.s.decor[0].cell})
    if(b){d.pick(first);d.pick(side)}
    d.mark('end',{...m(),cell:d.s.decor[0].cell,firstOpen:d.s.available.includes(first)})
  }else if(c.pattern==='switch'){
    const at=d.helpers.decide(start)
    d.pick(at)
    const to=d.helpers.decide(d.s,Boolean(b))
    d.pick(to)
    d.mark('placed',{...m(),from:at,to,columns:d.s.done.length})
    if(b&&d.s.status==='playing'){
      d.pick(at);d.pick(d.helpers.decide(d.s))
      d.mark('retry',m())
    }
    while(d.s.status==='playing'&&d.s.turn<80)d.pick(d.helpers.decide(d.s))
    d.mark('end',m())
  }else{
    const from=d.helpers.decide(start)
    d.pick(from)
    const to=d.helpers.decide(d.s)
    if(b===2){
      d.pick(d.helpers.decide(d.s,true))
      d.mark('end',m())
      return
    }
    if(b){
      d.pick(from)
      d.mark('putBack',{...m(),selected:d.s.selected,unchanged:JSON.stringify(d.s.board)===JSON.stringify(start.board)})
      d.pick(from)
    }
    d.pick(to)
    d.mark('end',{...m(),item:d.s.album[0],exposed:d.s.available.length})
  }
}

function noTriple(s){
  const {board:a,cols}=s
  for(const i of a.keys())for(const j of neighbors(s,i)){
    if(j<i||a[j]===a[i])continue
    const after=k=>k===i?a[j]:k===j?a[i]:a[k]
    function line(k,delta){
      let n=1
      for(const sign of [-1,1])for(let x=k+sign*delta;after(x)===after(k);x+=sign*delta){
        if(delta===1&&Math.floor(x/cols)!==Math.floor(k/cols))break
        n++
      }
      return n>=3
    }
    if(![i,j].some(k=>line(k,1)||line(k,cols)))return [i,j]
  }
  throw Error('未发现可回弹的相邻交换')
}
function ripe(s){
  const a=s.board
  for(const [i,v] of a.entries()){
    if(v<1||v>5||neighbors(s,i).some(k=>a[k]===v+5))continue
    for(const j of neighbors(s,i)){
      if(a[j]!==v)continue
      const r=neighbors(s,j).find(k=>a[k]===v+5)
      if(r!==undefined)return [i,j,r]
    }
  }
  throw Error('首盘未找到可比较的合并方向')
}
function longest(s){
  let best=[]
  function walk(path){
    if(path.length>best.length)best=path
    if(best.length>=5)return
    for(const j of neighbors(s,path.at(-1)))if(!path.includes(j)&&s.board[j]===s.wanted)walk([...path,j])
  }
  for(const [i,v] of s.board.entries())if(v===s.wanted)walk([i])
  return best
}
function merge(c,d,b){
  const s=d.s,m=()=>({moves:d.s.moves,remaining:d.s.remaining,earned:d.s.earned,chain:d.s.chain,event:d.s.event})
  if(c.pattern==='sweep'){
    if(b)for(const i of noTriple(s))d.pick(i)
    else d.wait(q=>q.moves===1&&!q.animating,d.pilot)
    d.mark('end',{...m(),unchanged:JSON.stringify(s.board)===JSON.stringify(d.s.board)})
  }else if(c.pattern==='switch'){
    const [i,j,r]=ripe(s)
    d.pick(b?j:i);d.pick(b?i:j)
    const dest=d.s.destination
    const adjacent=neighbors(d.s,dest).some(k=>d.s.board[k]===d.s.board[dest])
    d.mark('first',{...m(),fruit:s.board[i],dest,adjacent})
    if(adjacent){d.pick(dest);d.pick(r)}
    d.mark('end',m())
  }else{
    const route=longest(s)
    if(b===2&&route.length<5)return
    const length=[3,2,5][b]
    d.pick(route[0])
    for(const i of route.slice(1,length))d.move(i)
    d.tap('action')
    d.mark('end',{...m(),length,visible:route.length})

  }
}

function circuit(c,d,b){
  const s=d.s,i=s.cursor
  const row=()=>d.s.tiles.map(t=>t.ports)
  const status=()=>({moves:d.s.moves,remaining:d.s.remaining,powered:d.s.tiles.filter(t=>t.power).length})
  if(c.pattern==='sweep'){
    if(b){
      const lamp=s.tiles.findLastIndex(t=>t.goal&&t.ports&&t.ports!==15&&!t.source)
      assert.ok(lamp!==i)
      d.pick(lamp)
    }else{
      for(let n=0;n<3&&!d.s.tiles[i].power;n++)d.pick(i)
    }
    d.mark('end',status())
  }else if(c.pattern==='switch'){
    const pair=s.tiles[i].partner
    assert.ok(pair>=0)
    for(let n=0;n<(b?3:1);n++)d.pick(b?i:pair)
    d.mark('end',{...status(),pair:[i,pair],ports:row()})
  }else{
    const col=()=>row().filter((_,j)=>j%s.cols===i%s.cols)
    d.mark('start',{...status(),col:col()})
    d.pick(i);d.mark('one',{...status(),col:col()})
    d.pick(i);d.mark('two',{...status(),col:col()})
    if(b)d.pick(i)
    d.mark('end',{...status(),col:col()})
  }
}
export const board={collect,merge,circuit}

import {must,same} from '../bridge/plan.mjs'
import {shift,near,lines} from './boards.mjs'
const sorted=a=>a.slice().sort((x,y)=>x-y)
function fruit(a,b,edge){
  if(a.moves===b.moves){
    must(same(a.board,b.board)&&a.score===b.score,'uncommanded board edit')
    return
  }
  must(edge&&a.moves+1===b.moves&&b.remaining===a.remaining-1&&a.selection.length,'illegal fruit input')
  const pair=a.pattern==='pulse'?a.selection:a.selection.concat(a.cursor)
  const [i,j]=pair
  must(same(pair,b.lastPick)&&new Set(pair).size===pair.length&&pair.every((v,k)=>!k||near(a,v).includes(pair[k-1])),'fruit jump')
  const next=a.board.slice(),value=next[i]
  let gain=0,event
  if(a.pattern==='switch'){
    must(value>0&&value<11&&next[j]===value&&b.destination===j,'wrong growth')
    next[i]=0;next[j]=value>5?11:value+5
    gain=Number(next[j]===11)
    must(b.refills===a.refills?same(next,b.board):next.every((v,k)=>v!==11||b.board[k]===11),'lost growth')
    event=gain?'crown':'grow'
  }else{
    if(a.pattern==='sweep')[next[i],next[j]]=[next[j],next[i]]
    else must(pair.length>=3&&pair.every(n=>next[n]===value)&&b.waves.length===1,'invalid link')
    let count=0,found=false
    must(b.waves.length>0&&b.waves.length===b.chain&&b.chain<=12,'empty waves')
    for(const wave of b.waves){
      const positions=wave.map(x=>x.index)
      must(positions.length>=3&&new Set(positions).size===positions.length,'invalid wave')
      for(const {index,fruit} of wave){
        must(index>=0&&index<next.length&&fruit>0&&fruit<=5&&(next[index]===null||next[index]===fruit),'different removed fruit')
        next[index]=fruit
        if(fruit===a.wanted)found=true
      }
      // A refilled cell is unknown until exposed in a later wave or in the visible final board.
      const expected=a.pattern==='pulse'?pair:lines(a,next)
      must(same(sorted(positions),sorted(expected)),'bad simultaneous match')
      count+=positions.length
      for(let x=0;x<a.cols;x++){
        const col=next.map((_,p)=>p).filter(p=>p%a.cols===x)
        const surviving=col.filter(p=>!positions.includes(p)).map(p=>next[p])
        for(const p of col.reverse())next[p]=surviving.length?surviving.pop():null
      }
    }
    must(b.cleared===a.cleared+count&&b.board.every((v,k)=>v>0&&v<=5&&
      (b.refills>a.refills||next[k]===null||v===next[k])),'gravity mismatch')
    gain=found?1+Number(a.pattern==='sweep'?b.chain>1:pair.length>=5):0
    event=a.pattern==='pulse'?'link':'match'
  }
  must(b.score-a.score===Math.min(a.target-a.score,gain)&&b.earned===b.score-a.score,'unearned fruit point')
  return [event,pair,a.wanted,b.chain,b.cleared,b.refills]
}

export function recomputeTown(s){
  const all=s.tiles,active=[]
  let population=0,streets=0,output=0,power=0,ore=0
  if(s.pattern==='switch'){
    const open=new Set(all.flatMap((k,i)=>['power','mine','mill'].includes(k)?[i]:[]))
    while(open.size){
      const group=[open.values().next().value]
      open.delete(group[0])
      for(const k of group)for(const j of near(s,k))if(open.delete(j))group.push(j)
      const size=t=>group.filter(i=>all[i]===t).length
      const supply=5*size('power'),m=Math.min(size('mine'),supply),o=Math.min(size('mill'),4*m,supply-m)
      population+=m+2*o;output+=o;power+=supply-m-o;ore+=4*m-o
    }
  }else for(const [i,t] of all.entries())if(t==='home'){
    const adj=near(s,i),has=k=>adj.some(j=>all[j]===k)
    const people=s.pattern==='sweep'?Number(has('water'))*(1+Number(has('park'))):
      Number(adj.some(j=>Math.abs(j-i)===1&&all[j]==='tree'))+Number(adj.some(j=>Math.abs(j-i)===s.cols&&all[j]==='pond'))
    population+=people
    if(people>0){
      if(s.pattern==='pulse')streets+=active.filter(j=>adj.includes(j)).length
      active.push(i)
    }
  }
  const value=s.pattern==='sweep'?population:s.pattern==='switch'?output:active.length+streets
  return {population,streets,homes:active.length,output,power,ore,value,score:Math.min(s.target,value)}
}
function town(a,b,edge){
  const changed=a.tiles.flatMap((x,i)=>x!==b.tiles[i]?[i]:[])
  if(!changed.length){
    must(b.score===a.score&&a.money===b.money&&a.value===b.value,'preview credited')
    return
  }
  const i=changed[0],before=a.tiles[i],after=b.tiles[i]
  const costs={empty:0,home:2,water:2,park:1,power:3,mine:2,mill:2,tree:1,pond:1}
  must(changed.length===1&&(edge||a.pending)&&a.mode==='choose'&&b.mode==='map'&&a.cursor===i&&
    a.options[a.tool]===(after==='empty'?'remove':after)&&b.money>=0&&b.money===a.money-costs[after]+costs[before],'placement cost')
  const expected=recomputeTown(b)
  must(Object.keys(expected).every(k=>expected[k]===b[k]),'town network')
  return [after==='empty'?'remove':before==='empty'?'place':'replace',i,after,b.money,b.population,b.output,b.streets]
}
function logic(a,b,m,stack,edge){
  const state=s=>[s.player,s.boxes,s.lit,s.turn]
  must(b.score===b.lit.length&&b.remaining===a.budget-b.turn,'invalid steps')
  if(b.turn===a.turn){must(same(state(a),state(b)),'free teleport');return}
  if(b.turn<a.turn){
    must(edge&&same(stack.pop(),state(b)),'undo position mismatch')
    return ['undo',b.player]
  }
  const key=m&15
  must([1,2,4,8].includes(key)&&b.turn===a.turn+1&&!(m&16),'free walk')
  let to=a.player
  do{
    const j=shift(a,to,key)
    if(j<0||a.walls.includes(j))break
    to=j
  }while(a.pattern==='pulse')
  must(to===b.player&&to!==a.player&&to!==a.closed,'wrong stop')
  const boxes=a.boxes.slice(),lit=a.lit.slice()
  let kind=a.pattern==='pulse'?'slide':'walk'
  if(a.pattern==='sweep'&&boxes.includes(to)){
    const j=shift(a,to,key)
    must(j>=0&&!boxes.includes(j)&&!a.walls.includes(j),'box through wall')
    boxes.splice(boxes.indexOf(to),1)
    if(a.goals.includes(j)&&!lit.includes(j)){lit.push(j);kind='deliver'}
    else{boxes.push(j);kind='push'}
  }else if(a.pattern!=='sweep'){
    if(a.pattern==='switch')must(a.goals.indexOf(to)<=a.score,'wrong order')
    if(to===a.goals[a.score]){lit.push(to);kind=a.pattern==='pulse'?'slideGoal':'plate'}
  }
  if(a.pattern==='switch')must(b.closed===a.gates[lit.length%2],'gate mismatch')
  must(same(lit,b.lit)&&same(sorted(boxes),sorted(b.boxes)),'wrong board')
  stack.push(state(a))
  return [kind,a.player,b.player,b.boxes,b.closed,b.remaining]
}
export function checker(engine){
  const stack=[]
  return (a,b,m,prev)=>{
    const edge=!!(m&16)&&!(prev&16)
    must(a.status==='playing'&&b.target===5&&Number.isInteger(b.score)&&b.score>=0&&b.score<=5&&
      (b.status==='won')===(b.score===5),'end state')
    return engine==='merge'?fruit(a,b,edge):engine==='settle'?town(a,b,edge):logic(a,b,m,stack,edge)
  }
}

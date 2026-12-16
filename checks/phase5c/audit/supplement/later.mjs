// Readiness only. One structural transaction per mode. Never eligible for an action or reference verdict.
import {mounted,clockTrace,verifyReplay} from '../bridge/clock.mjs'
import {same,must,clean,issue} from '../bridge/plan.mjs'
import {requireClock} from './run.mjs'
export const deferred={
  merge:{fields:'cols rows board cursor selection wanted moves remaining cleared refills waves earned lastPick destination',
    missing:'multi-turn gravity refill custody and goal completion'},
  settle:{fields:'cols rows tiles preview tool money costs networks goods value output population links homes streets',
    missing:'network recomputation over replacements and removals to goal'},
  logic:{fields:'cols rows walls gates closed player boxes goals lit turn remaining rewinds',
    missing:'push assignment gate order slide stop and complete path to goal'}
}
const diff=(a,b,w)=>[b%w-a%w,Math.floor(b/w)-Math.floor(a/w)]
const adjacent=(i,j,w)=>diff(i,j,w).reduce((a,b)=>a+Math.abs(b),0)===1
function path(i,j,w){
  const [x,y]=diff(i,j,w)
  return [...Array(Math.abs(x)).fill(x<0?1:2),...Array(Math.abs(y)).fill(y<0?4:8)]
}
const keys=cmds=>cmds.flatMap(k=>[k,0,0,0])
function advance(a){
  const near=i=>a.board.map((x,j)=>j).filter(j=>adjacent(i,j,a.cols))
  for(const [i,v] of a.board.entries())for(const j of near(i)){
    if(a.pattern==='switch'){
      if(v>0&&v<11&&v===a.board[j])return {choice:[i,j],result:v>5?11:v+5}
    }else if(a.pattern==='pulse'){
      if(v!==a.wanted||a.board[j]!==v)continue
      for(const k of near(j))if(k!==i&&a.board[k]===v)return {choice:[i,j,k],hit:[i,j,k]}
    }else{
      if(v===a.board[j])continue
      const b=a.board.slice(),set=new Set()
      b[i]=a.board[j];b[j]=v
      for(let k=0;k<b.length;k++)for(const d of [a.cols,1]){
        if(d===1&&k%a.cols>a.cols-3)continue
        if(b[k]===b[k+d]&&b[k]===b[k+2*d])for(const q of [k,k+d,k+2*d])set.add(q)
      }
      if((set.has(i)||set.has(j))&&Array.from(set).some(k=>b[k]===a.wanted))
        return {choice:[i,j],hit:Array.from(set),swapped:b}
    }
  }
  throw Error('no simple transaction')
}
function merge(a,run){
  const {choice,hit,result,swapped}=advance(a),[i,j,k]=choice
  const cmds=[...path(a.cursor,i,a.cols),16,...path(i,j,a.cols),...(k==null?[]:path(j,k,a.cols))]
  const b=run('commit',keys([...cmds,16])),off=run('withoutLast',keys([...cmds,0]))
  must(same(off.board,a.board)&&off.score===0&&!off.moves,'merge without confirmation')
  must(b.moves===1&&same(b.lastPick,choice)&&b.remaining===a.remaining-1,'selection mismatch')
  if(result){
    must(b.destination===j&&b.board[j]===result&&!b.board[i]&&b.score===Number(result===11),'wrong growth')
  }else{
    const wave=b.waves[0],prior=swapped??a.board
    must(wave.length===hit.length&&hit.every(x=>wave.some(w=>w.index===x&&w.fruit===prior[x]))&&b.score>0,'wrong first wave')
  }
  return {choice,firstWave:b.waves[0]??null,after:b.board[j],score:b.score,off:off.score,refills:b.refills}
}
function settle(a,run){
  const group={sweep:['water','home'],switch:['power','mine','mill'],pulse:['tree','home']}[a.pattern]
  // Find a horizontal, vacant span. Traverse it with ordinary direction buttons.
  const pos=a.tiles.findIndex((_,i)=>i%a.cols<=a.cols-group.length&&group.every((_,j)=>a.tiles[i+j]==='empty'))
  must(pos>=0,'no open span')
  const cmds=path(a.cursor,pos,a.cols)
  for(let j=0;j<group.length;j++){
    if(j)cmds.push(2)
    cmds.push(16)
    if(j)cmds.push(8)
    cmds.push(16)
  }
  // Movements may queue confirmation, so separate this small control by a full travel window.
  const line=x=>x.flatMap(k=>[k,...Array(24).fill(0)])
  const s=run('place',line(cmds)),off=run('preview',line([...cmds.slice(0,-1),0]))
  const cost=group.reduce((n,k)=>n+a.costs[k],0)
  must(group.every((k,j)=>s.tiles[pos+j]===k)&&a.money-s.money===cost&&s.score===1,'unfunded structure')
  must(!off.score&&off.tiles[pos+group.length-1]==='empty'&&off.money-s.money===a.costs[group.at(-1)],'preview spent funds')
  if(a.pattern==='switch')must(s.output===1&&s.power===3&&s.ore===3,'bad local network')
  else must(s.homes===1&&s.population===1,'bad adjacency')
  return {pos,group,cost,actualMoney:s.money,score:s.score,off:off.score,output:s.output,population:s.population}
}
function logic(a,run){
  for(const off of [1,-1,a.cols,-a.cols]){
    const legal=(x,y)=>y>=0&&y<a.cols*a.rows&&adjacent(x,y,a.cols)&&!a.walls.includes(y)&&
      !a.boxes.includes(y)&&y!==a.closed&&(a.pattern!=='switch'||a.goals.indexOf(y)<=a.lit.length)
    let dest=a.player
    do{
      if(!legal(dest,dest+off))break
      dest+=off
    }while(a.pattern==='pulse')
    if(dest===a.player)continue
    const m=path(a.player,dest,a.cols)[0]
    const b=run('step',keys([m,0])),s=run('undo',keys([m,16]))
    must(b.player===dest&&b.turn===1&&b.remaining===a.remaining-1,'different destination')
    must(s.player===a.player&&s.turn===0&&s.rewinds===1&&s.remaining===a.remaining&&
      same(s.boxes,a.boxes)&&same(s.lit,a.lit)&&s.score===a.score,'undo mismatch')
    return {from:a.player,destination:dest,undo:s.player,score:b.score,afterUndo:s.score}
  }
  throw Error('no simple direction')
}
export function preflight(api,f,c){
  const out={status:'deferred',issues:[],credit:'pending_external_receipts',controls:{}}
  try{
    const spec=deferred[c.engine]
    must(!!spec,'unregistered engine')
    out.missing=spec.missing
    requireClock(api)
    const a=api.decorate(f)(c).snapshot()
    must(spec.fields.split(' ').every(k=>Object.hasOwn(a,k)),'draft schema drift')
    const run=(label,input)=>{
      let g
      const r=mounted(api,config=>(g=f(config)),c,input,{cap:input.length})
      out.controls[label]=clockTrace(r)
      must(!r.drift.length&&verifyReplay(api,f,c,r),'partial replay mismatch')
      return g.snapshot()
    }
    out.transaction={merge,settle,logic}[c.engine](a,run)
  }catch(e){out.issues.push(issue('preflight',clean(e)))}
  return out
}

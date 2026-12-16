// Orthogonal board + reversible turns + bounded solver. Pure rules, no DOM.
;(() => {
  const {check}=globalThis.ZC
  const dirs={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]}
  const position=(x,y)=>({x,y})
  function grid({map, maxMoves=0, allowUndo=true, historyLimit=512, slide=false}) {
    check(Array.isArray(map)&&map.length>=2&&map.length<=64,'grid height')
    const w=map[0].length, h=map.length
    check(w>=2&&w<=64 && map.every(r=>typeof r==='string'&&r.length===w&&/^[# .$*@+EokD!\-]+$/.test(r)), 'grid rows or symbols')
    check(Number.isSafeInteger(maxMoves)&&maxMoves>=0&&Number.isInteger(historyLimit)&&historyLimit>0&&historyLimit<=8192,'grid limits')
    const at=(x,y)=>x<0||x>=w||y<0||y>=h ? -1 : x+w*y
    const pos=i=>position(i%w,Math.floor(i/w))
    const cells=map.join('')
    const which=chars=>[...cells].flatMap((c,i)=>chars.includes(c)?[i]:[])
    const spawn=which('@+'), goals=which('.*+'), exits=which('E'), boxes=which('$*'), loot=which('ok')
    check(spawn.length===1&&boxes.length===goals.length,'one spawn and one goal per box')
    check(boxes.length||exits.length||loot.length,'missing objective')
    check(!cells.includes('D')||cells.includes('k'),'door without key')
    check(typeof slide==='boolean'&&(!slide||!boxes.length),'sliding grid supports objects, doors and exits, not boxes')
    const start={player:spawn[0],boxes,loot,moves:0,pushes:0,status:'playing',reason:''}
    const count=s=>s.boxes.reduce((n,p)=>n+Number(goals.includes(p)),0)
    const won=s=>!s.loot.length&&count(s)===goals.length&&(!exits.length||exits.includes(s.player))
    check(!won(start),'grid already solved')
    const doorsOpen=s=>!s.loot.some(i=>cells[i]==='k')
    const wall=(s,i)=>i<0 || cells[i]==='#' || (cells[i]==='D'&&!doorsOpen(s))
    const next=(p,dx,dy)=>at(p%w+dx,Math.floor(p/w)+dy)
    function step(s,d) {
      if (s.status!=='playing'||!Object.hasOwn(dirs,d)) return
      const [dx,dy]=dirs[d]
      const aim=next(s.player,dx,dy)
      if (wall(s,aim)) return
      const b=s.boxes.indexOf(aim), target=next(aim,dx,dy)
      if (b>=0 && (wall(s,target)||s.boxes.includes(target)||cells[target]==='!')) return
      const t={...s,player:aim,moves:s.moves+1}
      if (b>=0) {t.boxes=s.boxes.slice();t.boxes[b]=target;t.pushes++}
      if (s.loot.includes(aim)) t.loot=s.loot.filter(i=>i!==aim)
      if (cells[aim]==='!') {t.status='lost';t.reason='hazard'}
      else if (won(t)) t.status='won'
      else if (!slide&&maxMoves&&t.moves>=maxMoves) {t.status='lost';t.reason='limit'}
      return t
    }
    // One command is one turn, even if the player crosses many cells. The solver uses identical turns.
    // Stops at a wall, a closed door or a terminal event. Pick-ups apply in traversal order.
    function apply(s,d,trail) {
      const first=step(s,d)
      if(!first||!slide)return first
      const turn=s.moves+1
      let u=s,t=first
      while(true){
        t.moves=turn
        if(trail)trail.push({...pos(t.player),picked:t.loot.length!==u.loot.length?cells[t.player]:null})
        if(t.status!=='playing'||!Object.hasOwn(dirs,d))break
        u=t
        const next=step({...u,moves:s.moves},d)
        if(!next)break
        t=next
      }
      if(t.status==='playing'&&maxMoves&&turn>=maxMoves){t.status='lost';t.reason='limit'}
      return t
    }
    let current=start
    const history=[]
    const state=()=>({
      player:pos(current.player),boxes:current.boxes.map(pos),goals:goals.map(pos),exits:exits.map(pos),
      loot:current.loot.map(i=>({...pos(i),kind:cells[i]})),doorsOpen:doorsOpen(current),
      moves:current.moves,pushes:current.pushes,maxMoves,matched:count(current),status:current.status,
      reason:current.reason,canUndo:!!(allowUndo&&history.length)
    })
    function move(d) {
      const trail=[],s=current,t=apply(s,d,trail)
      if (!t) return {ok:false,type:s.status==='playing'?'blocked':'finished'}
      if (allowUndo) {history.push(s); if (history.length>historyLimit) history.shift()}
      current=t
      const b=s.boxes.indexOf(t.player)
      return {ok:true,type:b<0?'walk':'push',from:pos(s.player),to:pos(t.player),
        box:b<0?null:{index:b,from:pos(t.player),to:pos(t.boxes[b])},
        picked:slide?(trail.find(p=>p.picked)?.picked??null):s.loot.length!==t.loot.length?cells[t.player]:null,
        ...(slide?{trail}:{}),
        matched:count(t)-count(s),status:t.status}
    }
    function undo() {
      if (!history.length||!allowUndo) return false
      current=history.pop()
      return true
    }
    function reset(){current=start;history.length=0;return state()}
    const key=s=>s.player+'|'+s.boxes.slice().sort((a,b)=>a-b).join(',')+'|'+s.loot.join(',')
    // Breadth-first search. Distinguish exhausting the budget from proving a dead end.
    function solve({limit=50000,fromStart=false}={}) {
      check(Number.isInteger(limit)&&limit>=1&&limit<=400000,'search budget')
      const s=fromStart?start:current
      const queue=[{s,parent:-1,d:''}],seen=new Set([key(s)])
      for(let head=0;head<queue.length;head++){
        const item=queue[head]
        if (item.s.status==='won') {
          let path='',node=item
          while(node.parent>=0){path=node.d+path;node=queue[node.parent]}
          return {result:'solved',path,visited:head+1}
        }
        if (head>=limit) return {result:'budget',visited:head}
        for(const d of ['U','R','D','L']){
          const t=apply(item.s,d)
          if (!t||t.status==='lost') continue
          const k=key(t)
          if (!seen.has(k)) {
            if(seen.size>=limit*3+1)return {result:'budget',visited:head+1}
            seen.add(k);queue.push({s:t,parent:head,d})
          }
        }
      }
      return {result:'unsolvable',visited:queue.length}
    }
    return Object.freeze({w,h,cell:(x,y)=>cells[at(x,y)]||'#',state,move,undo,reset,solve})
  }
  globalThis.ZC.grid=grid
})()

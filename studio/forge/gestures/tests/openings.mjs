// Independent opening probe. Start a fresh scene for each option or tile.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {all,patterns,config,center,setup} from './scenes.mjs'

const seed=Number(process.argv.find(v=>v.startsWith('--seed='))?.slice(7)??81)
assert.ok(Number.isInteger(seed)&&seed>0&&seed<10000)
const results=[]
function expected(cfg,s,i){
  switch(cfg.engine){
    case 'workshop':case 'idle':return s.available[i]
    case 'deck':return s.hand[i].playable&&s.resting!==i
    case 'story':return !s.options[i].disabled
    case 'quest':return (s.options[i].cost??0)<=s.experience
    case 'collect':return s.available.includes(i)
    case 'circuit':return cfg.pattern==='pulse'?i%s.cols!==0:
      !!s.tiles[i].ports&&s.tiles[i].ports!==15&&!s.tiles[i].source
    case 'merge':return s.board[i]>0
    case 'tactics':return s.legal.includes(i)&&i!==s.waitCell
    case 'settle':return s.tiles[i]!=='rock'
    case 'logic':return s.previews.some(m=>m.to===i&&m.block===null)
  }
}
for(const engine of all)for(const pattern of patterns){
  const cfg=config(engine,pattern,{seed}),{g,a}=setup(cfg)
  const s=g.snapshot(),n=({workshop:4,idle:4,story:2,deck:3,quest:2})[engine]??s.cols*s.rows
  const hits=[],rejected=[]
  for(let i=0;i<n;i++){
    g.reset();a.clear()
    const start=g.snapshot(),xy=center(cfg,start,i),label=JSON.stringify({cfg,i,xy})
    const ok=a.tap(...xy,start)
    assert.equal(ok,expected(cfg,start,i),label)
    assert.equal(a.pending(),ok,label)
    if(!ok){
      assert.equal(a.step(start),null,label)
      rejected.push(i);continue
    }
    const trace=[]
    const col=engine==='circuit'&&pattern==='pulse'
    const goal=col?start.cols+i%start.cols:i
    for(let f=0;f<42;f++){
      const p=g.snapshot(),queued=a.pending(),keys=a.step(p)
      if(keys){
        assert.ok(queued,label)
        assert.deepEqual(Object.values(keys),[true])
        const k=Object.keys(keys)[0]
        trace.push([f,k])
        if(k==='action'){
          assert.equal(p.selected!=null&&!p.cols?p.selected:p.cursor,goal,label)
          assert.ok(!p.move&&!p.settling&&!p.animating)
        }
      }
      g.step(1/60,keys||{})
    }
    assert.equal(a.pending(),false)
    const end=g.snapshot(),actions=trace.filter(([,key])=>key==='action').length
    assert.equal(actions,engine==='logic'?0:1,label)
    if(engine==='logic'){
      const m=s.previews.find(m=>!m.block&&m.to===i)
      assert.deepEqual(trace,[[1,m.key]],label)
      assert.equal(end.player,i);assert.equal(end.turn,1)
    }else if(engine==='quest'){
      const o=s.options[i]
      assert.equal(end.phase,'run')
      if(pattern==='switch')assert.ok(end.active.some(v=>v.id===o.id))
      else assert.equal(end.mission.decision,o.kind)
      assert.equal(end.x,start.x)
    }else if(engine==='settle'){
      assert.equal(end.phase,'choose');assert.equal(end.cursor,i)
      assert.equal(end.placed,0);assert.equal(end.money,start.money)
    }else if(engine==='merge')assert.deepEqual(end.selection,[i],label)
    else assert.equal(end.serial??end.turn,1,label)
    hits.push({i,xy,goal,trace,phase:end.phase,turn:end.turn,serial:end.serial,
      player:end.player,selected:end.selected,cursor:end.cursor,decision:end.mission?.decision,
      event:typeof end.event==='string'?end.event:end.last?.type,score:end.score})
  }
  assert.ok(hits.length)
  results.push({cfg,slots:n,hitCount:hits.length,distinct:new Set(hits.map(h=>h.goal)).size,rejected,hits})
}
const totals={seed,groups:results.length,hitCount:0,distinct:0,slots:0}
for(const r of results)for(const k of ['hitCount','distinct','slots'])totals[k]+=r[k]
console.table(all.map(engine=>({engine,...Object.fromEntries(results.filter(r=>r.cfg.engine===engine)
  .map(r=>[r.cfg.pattern,`${r.hitCount}/${r.slots} (${r.distinct})`]))})))
console.log(totals)
if(process.argv.includes('--json'))console.log(JSON.stringify({totals,results},null,2))
if(process.argv.includes('--save'))writeFileSync(new URL('../evidence/openings-'+seed+'.json',import.meta.url),
  JSON.stringify({totals,results})+'\n',{flag:'wx'})

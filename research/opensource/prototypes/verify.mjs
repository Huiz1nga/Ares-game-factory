import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {singles,books,start,paths,price,steps,play,replay,water,neighbors,nextTrees} from './model.mjs'
import {checksFor,transferFor,experiments} from './cards.mjs'
const rows=JSON.parse(readFileSync(new URL('records.json',import.meta.url),'utf8')).candidates
const results=[]
let moves=0
for(const [i,b] of books.entries()){
  let wins=0,total=0,best=-1
  const reason={}
  function explore(s,path){
    const before=JSON.stringify(s)
    if(s.end){
      total++
      assert.deepEqual(steps(s),[])
      assert.throws(()=>play(s,0),RangeError)
      assert.deepEqual(s,replay(i,path))
      best=Math.max(best,s.score)
      reason[s.end]=(reason[s.end]||0)+1
      if(s.score>=b.goal)wins++
      return
    }
    const choices=steps(s)
    assert.ok(choices.some(a=>!a.off))
    assert.ok(s.t<b.n)
    for(const [k,a] of choices.entries()){
      if(a.off){assert.throws(()=>play(s,k),RangeError);continue}
      const {now,next,gain,due}=play(s,k)
      moves++
      assert.ok(gain&&due)
      assert.equal(JSON.stringify(s),before)
      assert.equal(now.t,s.t)
      assert.equal(next.t,s.t+1)
      assert.ok(next.score>=0&&Number.isInteger(next.score))
      if(i===0)assert.equal(next.score-s.score,(k?-1:2)+next.roads.filter(Boolean).length)
      if(i===1){
        assert.ok(next.mass<=3&&next.air>=0)
        assert.equal(next.air,Math.max(0,s.air-1-now.mass))
        assert.equal(next.score,next.end==='到港'?now.value:0)
        if(next.end)assert.equal(next.mass,0)
        if(!next.end&&next.d>7-next.t&&next.air>=next.d*(1+next.mass))assert.match(due,/来不及/)
      }
      if(i===2){
        const made=Number(k===1||k===0&&s.half)
        assert.equal(next.score-s.score,made*price(s))
        assert.equal(next.raw,s.raw+(k>=2?1:k===1?-2:-made))
        if(next.hot&&!next.end)assert.ok(steps(next)[0].off&&steps(next)[1].off)
      }
      if(i===3){
        assert.equal(next.score-s.score,[1,2,0][k])
        for(let p=8;p>=0;p--){
          const n=now.trees.filter((v,q)=>v===2&&Math.abs(q%3-p%3)+Math.abs(Math.floor(q/3)-Math.floor(p/3))===1).length
          assert.equal(next.trees[p],now.trees[p]?2:Number(n>=2))
        }
      }
      if(i===4){
        assert.ok(next.gates.length<=2)
        const w=water(next)
        assert.equal(w.open,!next.gates.includes(7)||next.gates.length<2)
        assert.equal(next.score-now.score,w.open?0:next.gates.includes(13)?1:3)
      }
      explore(next,path+k)
    }
  }
  explore(start(i),'')
  const [a,bp]=paths[i].slice(0,2).map(path=>replay(i,path))
  assert.ok(a.end&&bp.end&&a.score<b.goal&&bp.score>=b.goal)
  assert.deepEqual([a.score,bp.score,best,total,wins],[[12,15,15,32,2],[0,5,5,40,1],[3,12,12,2219,16],[6,8,8,212,2],[6,12,12,778,2]][i])
  const single=singles[i][0]
  assert.equal(single.length,paths[i][1].length)
  assert.equal([...single].filter((c,j)=>c!==paths[i][1][j]).length,1)
  const alt=replay(i,single)
  assert.ok(alt.end)
  assert.equal(alt.score,[13,2,3,6,6][i])
  results.push({single,scoreSingle:alt.score,key:b.key,a:paths[i][0],b:paths[i][1],scoreA:a.score,scoreB:bp.score,best,total,wins,reason})
}
assert.deepEqual(neighbors(4,5,5).sort(),[3,9])
assert.equal(replay(1,'00233').air,0)
assert.equal(replay(1,'01023').end,'缺氧失货')
assert.equal(replay(1,'0030303').end,'未及时到港')
assert.equal(replay(2,'03').half,1)
assert.equal(replay(2,'02').half,0)
assert.equal(replay(2,'030').score,1)
assert.equal(replay(2,'030').score,price(replay(2,'03')))
assert.equal(replay(4,'11111').score,2)
assert.equal(nextTrees(start(3).trees).filter(x=>x===1).length,5)
const initial=experiments()
assert.deepEqual(initial.map(c=>c.key),books.map(b=>b.key))
for(const c of initial){
  assert.ok(c.refs.every((id,j)=>rows.find(r=>r.id===id)?.files.some(f=>f.links.includes(c.sources[j]))))
  const expected=c.status==='已测近似'?1:0
  assert.equal(checksFor(c).length,expected)
  assert.equal(transferFor(c).length,expected)
  if(!expected)continue
  assert.deepEqual(Object.keys(checksFor(c)[0]),['id','name','do','expect','limit','source'])
  assert.deepEqual(Object.keys(transferFor(c)[0]),['id','title','action','test','limit','sources'])
  transferFor(c)[0].sources.length=0
  assert.ok(transferFor(c)[0].sources.length)
}
for(const cfg of [null,{}, {engine:'construct',pattern:'switch'},{engine:'expedition',pattern:'pulse'}]){
  assert.deepEqual(checksFor(cfg),[])
  assert.deepEqual(transferFor(cfg),[])
}
console.log(JSON.stringify({moves,terminalPaths:results.reduce((x,r)=>x+r.total,0),results},null,2))

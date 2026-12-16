import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {axes,axis,bands,match,play,brief} from './model.mjs'
import {probe} from './probes.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const db=JSON.parse(read('records.json')), report=JSON.parse(read('report.json'))

test('44 个新增项目，88 次局部推演，关联到固定文件',()=>{
  const names=new Set(), ids=new Set(), files=new Set()
  assert.equal(db.candidates.length,44)
  assert.equal(db.candidates.filter(row=>row.kind==='game').length,41)
  assert.equal(db.candidates.filter(row=>row.kind==='demo').length,1)
  assert.equal(db.candidates.filter(row=>row.kind==='tool').length,2)
  for(const r of db.candidates){
    for(const name of [r.source,...r.aliases]){
      assert(!names.has(name.toLowerCase()));names.add(name.toLowerCase())
    }
    assert(!ids.has(r.id));ids.add(r.id)
    assert.match(r.version,/^[a-f0-9]{40}$/)
    const {values,criterion,basis,predictions}=r.trial
    assert.ok(criterion.length&&basis.length&&r.limit.length)
    assert.notEqual(predictions[0],predictions[1])
    assert.ok(read('probes.mjs').includes(r.id+': x => '+criterion+','))
    assert.deepEqual(values.map(n=>probe(r.id,n)),[true,false],r.id)
    for(const f of [r.license.evidence,r.overview,...r.files]){
      files.add(f.url)
      assert(f.url.startsWith('https://github.com/'+r.source+'/blob/'+r.version+'/'))
      assert.match(f.sha256,/^[0-9a-f]{64}$/)
      assert(f.links.every(link=>link.startsWith(f.url+'#L') && read('SOURCES.md').includes(link)))
    }
  }
  assert.equal(files.size,167)
  assert.equal(report.fixedFiles,files.size)
  assert.equal(report.recordsSha256,createHash('sha256').update(read('records.json').replaceAll('\r\n','\n')).digest('hex'))
  assert.equal(report.verified,'SHA-256')
  assert.equal(report.online,true)
  assert.deepEqual(report.dedup,db.dedup)
  assert.equal(axes.length,6)
  for(const s of axes)assert.ok(s.links.length>=2&&s.links.every(id=>ids.has(id)))
})
const expected={
  tide: [[8,3],[0,3],[[1,5,0],[6,8,1]]],
  tea: [[6,4],[6,10],[[1,4,0],[5,7,1]]],
  leap: [[4,0],[4,7],[[0,2,0],[3,6,1]]],
  route: [[11,14],[5,2],[[2,7,1],[8,8,-1],[9,14,0]]],
  snow: [[6,0],[0,6],[[0,0,0],[1,1,-1],[2,2,1]]],
  beat: [[4,2],[4,7],[[10,60,0],[65,110,1]]]
}
for(const s of axes)test(s.tab+' · 默认动作收益、全范围边界和相同输入复现',()=>{
  const [A,B,runs]=expected[s.id]
  const scores=n=>match(s.id,n).results.map(r=>r.score)
  assert.deepEqual(scores(s.a),A)
  assert.deepEqual(scores(s.b),B)
  assert.equal(match(s.id,s.a).winner+match(s.id,s.b).winner,1)
  assert.deepEqual(bands(s.id).map(row=>Object.values(row)),runs)
  for(let x=s.lo;x<=s.hi;x+=s.step){
    const row=match(s.id,x)
    const oracle=runs.find(([lo,hi])=>x>=lo&&x<=hi)
    assert.equal(row.winner,oracle[2])
    for(const action of [0,1]){
      assert.deepEqual(row.results[action],play(s.id,x,action))
      assert.ok(row.results[action].why.length>0)
      assert.ok(brief(s.id,x,action).includes('B 得 '+row.results[action].score+' '+s.metric))
      assert.equal(brief(s.id,x,action).includes('两局参数相同'),x===s.a)
    }
    assert.deepEqual(row,match(s.id,x))
  }
})
test('压力达到上限、正好交付、压线起跳的等号方向',()=>{
  assert.equal(play('tide',6,0).snapped,true)
  assert.equal(play('tide',5,0).snapped,false)
  assert.equal(play('tea',5,1).teaOK,true)
  assert.equal(play('tea',4,1).teaOK,false)
  assert.equal(play('leap',3,1).landed,true)
  assert.equal(play('leap',2,1).landed,false)
  assert.equal(play('leap',0,0).landed,true)
  assert.equal(play('route',14,1).score,-4)
})
test('双拍逐毫秒覆盖 0 到 2000，早晚对称，容差两端包含',()=>{
  for(let d=0;d<=2000;d++){
    for(let k=10;k<=110;k+=5){
      const p=play('beat',k,1,d)
      assert.equal(p.hit,d>=240-k&&d<=240+k)
      assert.equal(p.score,p.hit?7:2)
      assert.equal(play('beat',k,0,d).score,4)
    }
  }
})
test('拒绝未知项、非法动作、非整数和跳过滑杆步长的值',()=>{
  for(const args of [['tide',0,1],['beat',64,0],['snow',3,1],['leap',1,-1],
    ['route',8.1,0],['beat',60,1,2001],['beat',60,1,-1],['beat',60,1,NaN]])
    assert.throws(()=>play(...args),RangeError)
  assert.throws(()=>axis('constructor'),RangeError)
  assert.throws(()=>probe('toString',0),RangeError)
})
test('六个独立 HTML 与合集无网络、外部文件或动态执行入口',()=>{
  for(const name of ['lab.html',...axes.map(s=>'play/'+s.id+'.html')]){
    const html=read(name)
    assert.ok(html.includes("default-src 'none'"))
    assert.doesNotMatch(html,/(?:https?:|\bsrc\s*=|\bhref\s*=|url\(|\bfetch\(|\beval\(|new Function|XMLHttpRequest|WebSocket|import\s*\(|\/\*(MODEL|ART|SETUP|EVENTS)\*\/)/i)
    assert.equal(html.match(/<script>/g).length,1)
    assert.ok(html.includes('name="viewport"'))
    assert.ok(html.includes('prefers-reduced-motion'))
  }
})

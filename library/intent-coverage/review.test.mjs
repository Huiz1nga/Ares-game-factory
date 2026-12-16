import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {read,json,digest,protocol} from './input.mjs'
import {cases} from './blind.mjs'
import {reader,classify,risks} from './current.mjs'
import {decisions} from './families.mjs'
import {pilot} from './dispatch.mjs'
const rows=json('matrix.json'),stamp=json('stamp.json'),s=json('summary.json')
const indexed=new Map(rows.map(r=>[r.id,r]))
const tab=file=>read(file+'.tsv').trimEnd().split('\n').slice(1).map(l=>l.split('\t'))
const distinct=(a,fn)=>new Set(a.map(fn)).size
const q=(genre,summary,extras={})=>reader({genre,play:'',summary,brief:'',body:'',...extras})
const pass={engine:'drive',pattern:'switch',decision:'pass',confidence:'strong'}
test('封存范围、21 个动作族及证据位置',()=>{
 assert.equal(rows.length,3341)
 assert.equal(indexed.size,protocol.scope)
 assert.equal(digest(rows),stamp.sha256)
 assert.equal(s.input,stamp.sha256)
 for(const [path,hash] of Object.entries(stamp.rules))if(!path.startsWith('..'))assert.equal(digest(read(path)),hash)
 assert.equal(Object.keys(stamp.current).length,21)
 assert.equal(rows.filter(r=>r.article).length,2932)
 for(const r of rows){
  assert.equal(!r.first,r.grade==='empty')
  if(r.first)assert.ok(stamp.current[r.first.engine].variants[r.first.pattern])
  if(r.grade==='core')assert.equal(r.first.decision,'pass')
  for(const [field,pos,size] of [...r.evidence,...Object.values(r.warn),...Object.values(r.families).flatMap(x=>[x.domain,...x.chain.filter(Boolean)])]){
   assert.ok(['genre','play','summary','brief','body'].includes(field))
   if(['brief','body'].includes(field))assert.match(r.article,/^[a-f0-9]{64}$/)
   assert.ok(Number.isInteger(pos)&&pos>=0&&Number.isInteger(size)&&size>=1)
  }
 }
})
test('不能靠类型、标题、强置信度、否定句或其他变体认定核心',()=>{
 assert.equal(classify(q('竞速',''),pass).grade,'part')
 assert.equal(classify(q('竞速','不会驾驶赛车过弯'),pass).grade,'part')
 assert.equal(classify(q('经营','',{title:'赛车漂移',id:'drive'}),pass).grade,'analogy')
 assert.equal(classify(q('竞速','选择弯道走线'),pass).grade,'core')
 assert.equal(classify(q('竞速','选择弯道走线'),{...pass,decision:'confirm'}).grade,'analogy')
 assert.equal(classify(q('塔防','沿路布置高塔'),{...pass,engine:'tactics'}).why,'variant')
 assert.equal(classify(q('塔防','沿路布置高塔'),null).grade,'empty')
})
test('风险提示独立，否定句不计为边界信号',()=>{
 const a=q('竞速','在开放世界中漂移。另有多人竞速、物理模拟、即时战略模式。')
 assert.equal(classify(a,pass).grade,'core')
 assert.deepEqual(Object.keys(risks(a)),['multi','realtime','physics','world'])
 assert.deepEqual(risks(q('赛车','没有多人和物理模拟。')), {})
})
test('五类筛选都需要描述中的行动、对象与约束',()=>{
 for(const [k,t,v] of [
  ['deduce','推理','调查案件并比对线索还原真相'],
  ['field','生存','为活下去收集木材搭建庇护所'],
  ['network','物流','规划铁路运送货物以疏通拥堵'],
  ['crew','战棋','每回合安排队员使用不同职业的组合技'],
  ['growth','局内成长','每局选择技能并组合搭配']
 ]){
  assert.equal(decisions(q(t,v))[k].reason,'candidate')
  assert.equal(decisions(q(t,'',{play:v}))[k],undefined)
  assert.equal(decisions(q(t,'无需'+v))[k],undefined)
  assert.equal(decisions(q('其他',v))[k],undefined)
 }
 assert.equal(decisions(q('社交推理','调查案件并比对线索还原真相')).deduce.reason,'excluded')
 assert.equal(decisions(q('推理','',{body:'调查案件。'+'甲'.repeat(350)+'。'+'乙'.repeat(280)+'。比对线索还原真相。'})).deduce.reason,'remote')
})
test('独立抽样、顺序复算、每个方向核对全部正例与六个难负例',()=>{
 assert.equal(cases.length,400)
 assert.equal(distinct(cases,c=>c.ticket),400)
 assert.equal(distinct(cases,c=>c.id),389)
 for(const d of protocol.directions){
  const eligible=rows.filter(x=>x.grade!=='core'&&x.families[d]?.reason==='candidate')
  const a=cases.filter(c=>c.direction===d&&c.stratum==='positive')
  const b=cases.filter(c=>c.direction===d&&c.stratum==='negative')
  assert.equal(b.length,6)
  assert.ok(b.every(c=>indexed.get(c.id).families[d].reason!=='candidate'))
  const order=r=>digest([protocol.seed,d,'positive',r.id].join('|'))
  eligible.sort((x,y)=>order(x)<order(y)?-1:1)
  assert.deepEqual(new Set(eligible.map(r=>r.id)),new Set(a.map(c=>c.id)))
  assert.deepEqual(new Set(eligible.slice(0,12).map(r=>r.id)),new Set(a.filter(c=>c.initial).map(c=>c.id)))
 }
 const strong=rows.filter(r=>r.first?.confidence==='strong'&&r.first.decision==='pass')
 assert.equal(strong.length,215)
 assert.deepEqual(new Set(strong.map(r=>r.id)),new Set(cases.filter(c=>c.direction==='current').map(c=>c.id)))
 assert.deepEqual(s.strong.marks,{C:111,S:87,U:16,X:1})
 assert.deepEqual(s.controls,{N:10,U:10,Y:10})
})
test('全量逐项明细、等级和边界无漏项',()=>{
 const works=tab('works')
 assert.equal(works.length,3341)
 assert.equal(distinct(works,r=>r[0]),3341)
 assert.deepEqual(s.existing,{core:255,part:1933,analogy:861,empty:292})
 assert.equal(s.warningUnion,1592)
 assert.equal(s.possibleRerank,20)
 assert.equal(works.filter(r=>r[2]==='pass').length,2349)
 assert.equal(works.filter(r=>r[2]==='confirm').length,700)
 for(const r of works){
  assert.equal(indexed.get(r[0]).grade,r[4])
  assert.ok(r[7].length)
  if(r[4]==='empty')assert.equal(r[1],'')
 }
})
test('乐观筛选与逐项判读分开，禁止重复计数、纳入难负例或可重排的核心候选',()=>{
 const r=tab('review'),net=r.filter(x=>x[9]==='是'),n=tab('direct'),p=n.filter(x=>x[3]==='P')
 assert.equal(r.length,400)
 assert.equal(net.length,124)
 assert.equal(n.length,124)
 assert.deepEqual(new Set(n.map(x=>x[0])),new Set(net.map(x=>x[0])))
 assert.ok(net.every(t=>t[3]==='positive'&&t[4]==='Y'&&indexed.get(t[1]).altCore.length===0))
 assert.deepEqual([s.upper.distinct,s.supported.distinct,distinct(net,x=>x[1]),distinct(p,x=>x[1])],[152,124,123,67])
 assert.equal(p.length,68)
 assert.equal(p.filter(x=>x[6]==='').length,39)
 assert.equal(s.pairwise.filter(x=>x.upper.length).length,3)
 assert.equal(s.pairwise.filter(x=>x.net.length).length,1)
 assert.equal(json('direct.json').all.noWarning,38)
 assert.ok(!p.some(x=>!indexed.get(x[1]).first))
})
test('补充调度仅作为排除主表后的独立观察',()=>{
 const frame=json('dispatch-frame.json'),ds=json('dispatch-stats.json'),t=tab('dispatch')
 assert.equal(frame.rule,digest(read('dispatch.mjs')))
 assert.equal(ds.frame,digest(frame))
 assert.equal(t.length,142)
 assert.equal(distinct(t,x=>x[1]),142)
 assert.equal(t.filter(x=>x[11]==='true'&&x[3]==='none').length,5)
 assert.ok(t.every(x=>x[11]!=='true'||(x[8]===''&&x[9]==='Y')))
 assert.equal(pilot({summary:'无需给队员安排任务'}),null)
 assert.ok(pilot({summary:'给队员安排任务'}))
 // Frozen diagnostic only considers first matches. This phrasing collides on 分配.
 assert.equal(pilot({summary:'给队员分配任务'}),null)
 assert.equal(tab('priority').length,88)
 assert.equal(json('priority.json').groups.none.n,292)
})
test('只读复算主表、上下文复核、调度和优先级，无需商店缓存',()=>{
 for(const name of ['estimate','direct','dispatch-eval','priorities'])execFileSync(process.execPath,[fileURLToPath(new URL('./'+name+'.mjs',import.meta.url)),'--verify'],{windowsHide:true})
})

test('产品表逐项对齐，候选、线索与无首项分列',()=>{
 const board=tab('board')
 assert.equal(board.length,3341)
 assert.equal(distinct(board,x=>x[1]),3341)
 assert.ok(board.every(x=>indexed.has(x[1])&&x.length===16&&x[4]))
 assert.equal(board.filter(x=>x[10]).length,67)
 assert.equal(board.filter(x=>!x[3]&&x[10]).length,0)
 assert.equal(board.filter(x=>!x[3]&&x[12]).length,5)
 assert.equal(board.filter(x=>x[12]&&x[10]).length,0)
 assert.equal(board.filter(x=>x[4]==='复核局部').length,87)
})

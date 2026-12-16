import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {isPublicFixture, candidateGate, readerDraft, change, fresh, count, report, validate, storageKey, randomPath, blindView, nextGroup} from '../study.mjs';
import {cases} from '../fixtures.mjs';

const consent = {agree:true,first:true};
const secret = '合成标记-不可导出-13988880000-a@example.invalid';
const raw = {recipient:secret,raw:'  '+secret+'<img>\n '};
const core = {moment:secret, outcome:secret, reject:secret};
const profile = {audience:'自娱表达',device:'常用手机',jargon:'否',named:'多款',feeling:'否',names:secret,extra:secret};
const entry = {note:secret,reason:secret,picks:[{gameId:secret,momentId:secret,priority:'exclude'}]};
const plan = {plan:'采满三朵花后开门。',source:'主持人誊录',lookup:'全部找到',expressed:'是',refusal:'是',prompted:'否'};
const blind = {action:secret,result:secret,scope:secret};
const author = {accept:'是',accurate:'是',actual:secret,confused:'否'};
const review = {independent:'是',overpromise:'否',gap:secret};
const run = (s,events) => events.reduce((o,[op,data],i)=>change(o,op,data,1000*(i+1),()=> 'free'),s);
const pre = [['consent',consent],['raw',raw],['core',core],['profile',profile]];
const post = [['entry',entry],['plan',plan],['blind',blind],['author',author],['review',review]];
const exercise = () => fresh('synthetic');
const stop = [['consent',consent],['raw',raw],['exit',{reason:'时间不够'}]];

test('公开合成题只有 id 与 text，内容独立且不重复',()=>{
  assert.equal(cases.length,40);
  assert.equal(new Set(cases.map(r=>r.id)).size,40);
  assert.equal(new Set(cases.map(r=>r.text)).size,40);
  for(const c of cases) {
    assert.deepEqual(Object.keys(c).sort(),['id','text']);
    assert.ok(c.id.startsWith('S') && c.text.trim());
  }
});

test('拒绝、重复参与、跳步和空原话均拦截，撤回删除整次记录',()=>{
  for(const bad of [{agree:false,first:true},{first:false,agree:true},{}]) assert.throws(()=>change(exercise(),'consent',bad));
  const s=change(exercise(),'consent',consent);
  assert.throws(()=>change(s,'profile',profile));
  assert.throws(()=>change(s,'raw',{...raw,raw:'  '}));
  assert.equal(change(s,'exit',{reason:'其他或未说明'}).rows[0].slot,undefined);
  const preExit=report(change(s,'exit',{reason:'时间不够'}));
  assert.equal(preExit.beforeRaw.interrupted,1);
  assert.equal(preExit.analysis.total,0);
  const gone=change(run(exercise(),pre),'withdraw');
  assert.equal(gone.current,null);
  assert.equal(gone.rows.length,0);
  assert.ok(!JSON.stringify(gone).includes(secret));
});

test('原话逐字锁定，随机入口只在资料齐备后生成，切换顺序及理由保留',()=>{
  const s=run(exercise(),pre.slice(0,3));
  assert.equal(s.current.raw,raw.raw);
  assert.equal(s.current.assigned,undefined);
  assert.throws(()=>change(s,'raw',raw));
  assert.throws(()=>change(s,'profile',{...profile,extra:''}));
  for(const start of ['free','reference']) {
    const ready=change(s,'profile',profile,5000,()=>start);
    const first=change(ready,'switch',{...entry,picks:[],note:''},7000);
    const tried=change(ready,'switch',{...entry,initialReason:'试试'},7000);
    assert.equal(tried.current.first,start);
    assert.equal(tried.current.firstReason,'试试');
    const back=change(first,'switch',{...entry,reason:'再想想'},8500);
    assert.equal(back.current.assigned,start);
    assert.notEqual(back.current.first,start);
    assert.equal(back.current.path,start);
    assert.equal(back.current.firstReason,secret);
    assert.deepEqual(back.current.switches.map(x=>x.after),[2,4]);
    assert.equal(back.current.switches[1].reason,'再想想');
    assert.ok(['free','reference'].includes(randomPath()));
  }
});
test('三次追问封顶，复述偏离与错承诺可同时记录',()=>{
  let s=run(exercise(),pre);
  const qa = {...entry,question:secret,answer:secret};
  for(let i=0;i<3;i++) s=change(s,'ask',qa);
  assert.throws(()=>change(s,'ask',qa));
  assert.throws(()=>change(s,'entry',{...entry,picks:['a','b','c','d'].map(gameId=>({...entry.picks[0],gameId}))}));
  const done=run(s,[...post.slice(0,3),['author',{...author,accurate:'否'}],['review',{...review,overpromise:'是'}]]);
  assert.equal(done.rows[0].status,'failed');
  assert.deepEqual(done.rows[0].flags,['三次追问仍误解','复述偏离原意','错承诺']);
  assert.equal(report(done).analysis.wrong,1);
  assert.equal(report(done).analysis.joint,0);
});

test('独立复述只见方案，必须先锁定复述，再由作者、记录者分别核实',()=>{
  const s=run(exercise(),[...pre,...post.slice(0,2)]);
  assert.deepEqual(blindView(s.current),{plan:plan.plan});
  assert.throws(()=>change(s,'author',author));
  const a=change(s,'blind',blind);
  assert.throws(()=>change(a,'blind',blind));
  assert.throws(()=>change(a,'review',review));
  const b=change(a,'author',author);
  assert.throws(()=>change(b,'review',{...review,overpromise:'是',gap:''}));
  const d=report(change(b,'review',review));
  assert.equal(d.analysis.joint,1);
  assert.equal(d.analysis.named,1);
  assert.equal(d.realCount,0);
  assert.ok(!JSON.stringify(d).includes(secret));
  assert.ok(!JSON.stringify(d).includes(plan.plan));
});
test('只讲感受和未点名者不计入作品命中分母',()=>{
  const s=run(exercise(),[...pre.slice(0,3),['profile',{...profile,named:'未点名',feeling:'是'}],
    ...post.slice(0,4),['review',{...review,testable:'是'}]]);
  const d=report(s);
  assert.equal(d.analysis.named,0);
  assert.equal(d.analysis.lookup['全部找到'],0);
  assert.equal(d.analysis.testable,1);
  assert.equal(d.rows[0].lookup,undefined);
  assert.equal(s.rows[0].duration,8);
  assert.equal(s.rows[0].entryTime,1);
});
test('合成与真人存储和验证相互隔离',()=>{
  assert.notEqual(storageKey('real'),storageKey('synthetic'));
  assert.equal(report(fresh('real')).realCount,0);
  const s=run(exercise(),[...pre,...post]);
  assert.throws(()=>validate(s,'real'));
  assert.throws(()=>validate({...s,mode:'real'},'real'));
  assert.equal(report(s).mode,'synthetic');
  assert.equal(report(s).source,'合成演练');
  assert.equal(report(s).realCount,0);
});
test('分流边界、定稿、留出明细屏蔽、中断和封顶（只用临时合成数据）',()=>{
  let s=exercise();
  assert.throws(()=>change(s,'freeze',{confirmed:true}));
  for(let i=0;i<40;i++) s=run(s,stop);
  assert.equal(count(s),40);
  assert.equal(s.rows.at(-1).group,'analysis');
  assert.throws(()=>change(s,'consent',consent));
  assert.throws(()=>change(s,'freeze',{confirmed:false}));
  s=change(s,'freeze',{confirmed:true});
  for(let i=0;i<19;i++) s=run(s,i<15?[...pre,...post]:stop);
  assert.equal(s.rows[40].group,'holdout');
  assert.equal(report(s).holdout,null);
  assert.equal(report(s).holdoutCount,19);
  assert.equal(report(s).rows.length,40);
  s=run(s,[...stop.slice(0,2),['fail',{reason:'错承诺'}]]);
  const d=report(s);
  assert.equal(d.holdout.joint,15);
  assert.equal(d.holdout.interrupted,4);
  assert.equal(d.holdout.failed,1);
  assert.equal(d.holdout.wrong,1);
  assert.equal(d.threshold,'未判定');
  assert.equal(d.rows.length,60);
  assert.equal(d.realCount,0);
  assert.throws(()=>change(s,'consent',consent));
  assert.throws(()=>nextGroup(60));
  assert.throws(()=>nextGroup(-1));
});
test('交接只校验公开的封存摘要格式，测试不打开留出内容',async()=>{
  const manifest = await readFile(new URL('../HOLDOUT.sha256',import.meta.url),'utf8');
  assert.match(manifest.trim(),/^[a-f0-9]{64}  private\/holdout\.json$/);
  assert.notEqual(manifest.slice(0,64),createHash('sha256').update(JSON.stringify(cases)).digest('hex'));
});
test('方案不带出生成器的引文或作者完整原句',()=>{
  const r=run(exercise(),[...pre,post[0]]).current;
  const draft={title:'花园',summary:'收集花朵。',applied:[secret],gaps:[secret],conflicts:[secret],questions:[secret]};
  const clean=readerDraft(draft,r);
  assert.ok(!clean.includes(secret) && clean.includes('未覆盖 1 项'));
  assert.equal(readerDraft({...draft,summary:raw.raw},r),'');
  const s=run(exercise(),[...pre,post[0]]);
  assert.throws(()=>change(s,'plan',{...plan,plan:raw.raw}));
});
test('仅验证门槛算式，20 条中至少 15 条双方确认且零错承诺',()=>{
  const m={total:20,joint:15,wrong:0,unchecked:0};
  assert.equal(candidateGate(m),'达到候选门槛');
  assert.equal(candidateGate({...m,total:19}),'未判定');
  assert.equal(candidateGate({...m,joint:14}),'未达到候选门槛');
  assert.match(candidateGate({...m,wrong:1}),/错承诺/);
  assert.match(candidateGate({...m,unchecked:1}),/未核实/);
});
test('发生提示或拒绝项表达失败时，双方点头也不算有效通过',()=>{
  const s=run(exercise(),[...pre,post[0],['plan',{...plan,prompted:'是',refusal:'否'}],...post.slice(2)]);
  const m=report(s).analysis;
  assert.equal(m.agreed,1);
  assert.equal(m.joint,0);
  assert.equal(m.failed,1);
  assert.equal(m.failures['拒绝项难表达'],1);
  assert.equal(m.failures['主持人提示或代答'],1);
  assert.throws(()=>change(run(exercise(),pre),'fail',{reason:'三次追问仍误解'}));
});
test('公开合成题即使改了标点或空白也能被真人页面拦截',async()=>{
  for (const c of cases) assert.ok(await isPublicFixture('  '+c.text+'！'));
  assert.equal(await isPublicFixture('完全独立的测试占位文字'),false);
});

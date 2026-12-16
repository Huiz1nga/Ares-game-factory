import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileWithCatalog } from '../core.mjs';

// 全部是合成样例，不含真实受试者、正式目录或留出评估题。
const fixture = [
  ['舟', ['route', 'neon', 'brisk', 'strict']],
  ['园', ['garden', 'mint', 'short', 'forgiving']],
  ['棋', ['grid', 'ink', 'long', 'calm']],
  ['灯', ['neon', 'dusk', 'unsupported']],
].map(([id,tags]) => ({ id, title: '合成' + id, moments: tags.map((tag,i) => ({
  id: id + i, label: id + '的第' + (i + 1) + '刻', tag,
})) }));
const pick = (id, priority = 'prefer') => ({ gameId: id[0], momentId: id, priority });
const c = (text = '', picks = []) => compileWithCatalog({text, picks}, fixture);
const defaults = { palette: 'dusk', pace: 'calm', forgiving: true, target: 5 };

function checkPlan(plan) {
  assert.deepEqual(Object.keys(plan).sort(), ['applied','conflicts','engine','gaps','params','questions','summary','title']);
  assert.equal(typeof plan.title, 'string');
  assert.equal(typeof plan.summary, 'string');
  assert.ok(['route','garden','grid',null].includes(plan.engine));
  assert.deepEqual(Object.keys(plan.params).sort(), ['forgiving','pace','palette','target']);
  assert.ok([3,5,7].includes(plan.params.target));
  assert.ok(['dusk','mint','ink','neon'].includes(plan.params.palette));
  assert.ok(['brisk','calm'].includes(plan.params.pace));
  assert.equal(typeof plan.params.forgiving,'boolean');
  for (const key of ['applied','gaps','conflicts','questions']) {
    assert.ok(Array.isArray(plan[key]));
    assert.ok(plan[key].every(v => typeof v === 'string' && v.length));
  }
  assert.deepEqual(JSON.parse(JSON.stringify(plan)), plan);
  if (plan.conflicts.length) assert.equal(plan.engine,null);
  if (!plan.engine) assert.ok(plan.questions.length);
}
function blocked(plan) {
  checkPlan(plan);
  assert.equal(plan.engine, null);
  assert.ok(plan.conflicts.length > 0);
}

test('空白、只给气氛、只给作品名、只给排除，都先问做什么', () => {
  for (const text of ['', '   \n', '想要薄荷绿', '想要像光遇', '不要走格子', '我也说不清']) {
    const plan = c(text);
    checkPlan(plan);
    assert.equal(plan.engine, null, text);
  }
  assert.deepEqual(c().params, defaults);
  assert.equal(c('',[pick('舟1')]).engine, null);
  assert.doesNotMatch(c('不要走格子').questions[0], /方格/);
});
test('零参考口述与工作台三个入口', () => {
  for (const [text,engine,params] of [
    ['想在岔路选航线，控制速度，节奏慢一点，允许失误。','route',defaults],
    ['想经营小店，采收作物，按订单配货，用薄荷色。','garden',{...defaults,palette:'mint'}],
    ['想走格子解谜，收集 3 个目标，走错还能重试。','grid',{...defaults,target:3}],
    ['收菜','garden',defaults], ['控速','route',defaults], ['走格子','grid',defaults],
    ['做七单，画面用水墨，紧张一点，一错就输','garden',{target:7,pace:'brisk',palette:'ink',forgiving:false}],
    ['捡到３颗晶石','grid',{...defaults,target:3}],
    ['穿过五道光环','route',defaults],
  ]) {
    const plan = c(text);
    checkPlan(plan);
    assert.equal(plan.engine,engine,text);
    assert.deepEqual(plan.params,params,text);
    assert.match(plan.summary,new RegExp(String(params.target)));
  }
});
test('否定、并列、转折、句尾及双重否定', () => {
  for (const text of [
    '不要种田和走格子，改成选路', '不想解谜，只想开船', '不是收菜而是选路',
    '收菜和解谜都不要，想要航线', '航线不能少，种菜不要', '不能没有航线，别做订单',
  ]) assert.equal(c(text).engine,'route',text);
  for (const text of ['航线，不要快节奏', '航线，别太快', '航线，快节奏不要', '航线，禁止快节奏']) {
    assert.equal(c(text,[pick('舟2')]).params.pace,'calm',text);
    blocked(c(text,[pick('舟2','must')]));
  }
  assert.equal(c('走格子，别太简单').params.forgiving,false);
  assert.equal(c('采收，不要黄昏也别用薄荷绿').params.palette,'neon');
  assert.equal(c('选路，不要目标5个').params.target,3);
  assert.ok(!c('走格子，不想联机，也不要战斗').gaps.length);
});
test('一句指定多项，保留准确的原话证据', () => {
  const p = c('玩选路，墨线，快一点，不给重试，目标 7 个');
  assert.deepEqual(p.params,{palette:'ink',pace:'brisk',forgiving:false,target:7});
  for (const term of ['选路','墨线','快一点','不给重试','目标 7 个']) assert.ok(p.applied.some(x => x.includes(term)),term);
});
test('数量优先于笼统长短，时长、人数和目标不混用', () => {
  for (const text of ['走格子，短一点，目标7','走格子，收集七个，短局','走格子，把三颗改成七颗']) {
    assert.equal(c(text).params.target,7,text);
  }
  for (const text of ['种菜，三分钟','选路，7秒内','解谜，3个人一起玩','种田，七款参考','做一个选路游戏','走格子，7步内']) {
    assert.equal(c(text).params.target,5,text);
  }
  for (const text of ['我要接六单','做订单，把三杯改成六杯','走格子，收集13个','收菜，目标0','选路，目标3.5']) {
    const p = c(text);
    assert.equal(p.engine,null,text);
    assert.match(p.gaps.join(''),/只能选/);
    assert.match(p.questions.join(''),/3、5 或 7/);
  }
  assert.equal(c('走格子，最好收集六个').engine,'grid');
});
test('模糊反馈指向真实参数，说明近似边界', () => {
  for (const [feedback, key, value] of [
    ['太飘','pace','calm'], ['没爽感','pace','brisk'], ['太慢','pace','brisk'],
    ['慢一点','pace','calm'], ['有点飘','pace','calm'], ['跟不上','pace','calm'],
    ['太简单','forgiving',false], ['老是失败','forgiving',true], ['太难','forgiving',true],
    ['太短','target',7], ['一局太久','target',3], ['太暗','palette','mint'], ['太花哨','palette','ink'],
  ]) {
    const plan = c('航线，' + feedback,[pick('舟2'),pick('舟3')]);
    assert.equal(plan.params[key],value,feedback);
    assert.ok(plan.applied.some(x=>x.includes(feedback)),feedback);
  }
  assert.match(c('选路，太飘').gaps.join(''),/惯性/);
  assert.match(c('选路，没爽感').gaps.join(''),/音效/);
  assert.ok(c('选路，太飘又没爽感').questions.length);
});
test('否定优先于偏好，锁定优先于口头软偏好，丢失项说明原因', () => {
  const p = c('收菜，最好快节奏，别用霓虹',[pick('舟1'), pick('棋3','must')]);
  assert.equal(p.engine,'garden');
  assert.equal(p.params.pace,'calm');
  assert.equal(p.params.palette,'dusk');
  assert.match(p.gaps.join(''),/霓虹.*排除/);
  assert.match(p.gaps.join(''),/快节奏/);
  assert.ok(!p.conflicts.length);
  assert.equal(c('收菜，必须保留薄荷绿',[pick('舟1')]).params.palette,'mint');
});
test('同款可选多项，三款按作品计，第四款暂停不截断', () => {
  const picks = ['舟0','舟1','舟2','园2','棋1'].map(id => pick(id));
  const p = c('',picks);
  assert.equal(p.engine,'route');
  assert.deepEqual(p.params,{ palette:'neon',pace:'brisk',forgiving:true,target:3 });
  assert.match(p.gaps.join(''),/合成棋/);
  assert.ok(p.questions.length);
  blocked(c('',[...picks,pick('灯0')]));
  assert.deepEqual(c('',[pick('舟0'),pick('舟0')]),c('',[pick('舟0')]));
});
test('硬冲突和没有余项的排除组合均暂停，并给出选择', () => {
  for (const text of ['必须保留霓虹，必须保留水墨','必须快节奏又必须慢节奏','必须轻松，但必须失败清零',
    '走格子和种田都必须','不要快也不要慢','必须保留选路，不要航线','走格子，必须收集3个，必须收集7个',
    '不要选路、收菜和走格子','订单，不想计时','走格子，不要步数限制','必须联机，不要联机']) blocked(c(text));
  for (const [a,b] of [['舟0','园0'],['园0','棋0'],['舟1','园1'],['舟2','棋3'],['舟3','园3'],['园2','棋2']]) {
    blocked(c('',[pick(a,'must'),pick(b,'must')]));
    blocked(c('',[pick(b,'must'),pick(a,'must')]));
    blocked(c('',[pick(a,'must'),pick(a,'exclude')]));
  }
  blocked(c('选路',[pick('舟1','must'),pick('灯0','exclude')]));
  blocked(c('',[pick('舟0'),pick('棋0')]));
});
test('三款融合，逐项移除只改变相应维度，不编造参考增益', () => {
  const picks = ['舟0','舟2','园2','棋1'].map(id => pick(id));
  const p = c('',picks);
  assert.equal(p.engine,'route');
  assert.deepEqual(p.params,{palette:'ink',pace:'brisk',forgiving:true,target:3});
  assert.equal(p.applied.length,4);
  assert.doesNotMatch(p.title+p.summary,/合成/);
  const remove = n => c('',picks.filter((_,i) => i !== n));
  assert.equal(remove(0).engine,null);
  for (const [i,key] of [[1,'pace'],[2,'target'],[3,'palette']]) {
    assert.equal(remove(i).engine,p.engine);
    assert.deepEqual(remove(i).params,{...p.params,[key]:defaults[key]});
    assert.match(p.applied.join(''),/去掉后改为/);
  }
  assert.match(c('解谜',[pick('棋3')]).applied.join(''),/默认值/);
  assert.match(c('选路，用霓虹',[pick('舟1')]).applied.join(''),/相同依据/);
  assert.match(c('解谜',[pick('灯1','exclude')]).applied.join(''),/去掉后改为暮色/);
});
test('研究项、范围外请求和失效引用都不会伪装成已实现', () => {
  const research = c('做订单',[pick('灯2')]);
  assert.equal(research.engine,'garden');
  assert.match(research.gaps.join(''),/合成灯.*研究/);
  assert.doesNotMatch(research.applied.join(''),/合成灯/);
  assert.equal(c('采收',[pick('灯2','must')]).engine,null);
  blocked(c('走格子',[pick('灯2','must'),pick('灯2','exclude')]));
  for (const text of ['我想实时联机','自由飞行','卡牌对战','原版角色复刻','多人开放世界','做个推箱子','做个射击游戏','解谜，必须联机','选路，必须能漂移']) {
    const p = c(text);
    assert.equal(p.engine,null,text);
    assert.ok(p.gaps.length,text);
    checkPlan(p);
  }
  for (const bad of [[null],[{}],[pick('舟9','must')],[pick('舟0','toString')],[pick('鬼0')],42]) {
    const p = c('航线',bad);
    checkPlan(p);
    assert.equal(p.engine,null);
    assert.ok(p.gaps.length);
  }
});
test('结果可复现且无跨调用污染，输入不变，不执行文本', () => {
  const input = Object.freeze({ text:'走格子，<script>throw 1</script>',picks:Object.freeze([Object.freeze(pick('舟2'))]) });
  const first = compileWithCatalog(input,fixture);
  const expected = structuredClone(first);
  first.applied.push('额外文本');
  first.params.pace = 'calm';
  assert.deepEqual(compileWithCatalog(input,fixture), expected);
  checkPlan(compileWithCatalog(null,fixture));
  checkPlan(compileWithCatalog({ text: 3 },fixture));
  checkPlan(c('我想做一个'.repeat(96) + '测试'));
});
test('否定只修饰相邻要求，不能把后面的玩法一起排除', () => {
  for (const text of ['不要战斗的解谜游戏','不要太难的走格子','我想要不太难的解谜','无联机的解谜游戏']) {
    const p = c(text);
    assert.equal(p.engine,'grid',text);
    assert.equal(p.params.forgiving,true,text);
  }
  assert.equal(c('不想要太快，走格子').params.pace,'calm');
  assert.equal(c('选路，不要太飘').params.pace,'calm');
  assert.equal(c('最难的解谜').params.forgiving,false);
  assert.equal(c('开船，想要无限重试').engine,'route');
  assert.match(c('开船，想要无限重试').gaps.join(''),/无限重试/);
  assert.equal(c('走格子必须有只企鹅').engine,null);
});
test('订单固定计时，自动交货单独判断，地块不是交单数', () => {
  for (const text of ['不要倒计时，也别自动交货','采收，不用计时','我想要没有时间限制的订单游戏','收菜，别限时']) {
    for (const picks of [[],[pick('园0','must')]]) {
      const plan = c(text,picks);
      blocked(plan);
      assert.match(plan.conflicts.join(''),/倒计时/);
      assert.doesNotMatch(plan.applied.join(''),/倒计时|排除“采收配货/);
    }
  }
  for (const text of ['不自动交货','接单，别自动交货','不要自动发货','收菜，我想自己交单','手动提交订单']) {
    const plan = c(text);
    assert.equal(plan.engine,'garden',text);
    assert.equal(plan.conflicts.length,0);
    assert.match(plan.applied.join(''),/手动发货/);
    assert.doesNotMatch(plan.applied.join(''),/排除“采收配货/);
  }
  blocked(c('接单，不要手动交货'));
  assert.equal(c('必须自动交货，接单').engine,null);
  for (const zone of ['两块地','2块农田','三块菜地','七块田']) {
    const plan = c('采收' + zone);
    assert.equal(plan.engine,'garden',zone);
    assert.equal(plan.params.target,5,zone);
    assert.doesNotMatch(plan.gaps.join(''),/目标数/);
    assert.match(plan.gaps.join(''),/地块数量/);
    assert.equal(c('采收' + zone + '，完成七单').params.target,7,zone);
  }
});
test('60 条合成口语微调，逐条对照相反的参考偏好', () => {
  const cases = [
    ['pace','calm','舟2','太飘 有点飘 不跟手 刹不住 太滑 手忙脚乱 跟不上 反应不过来 慢一点 先放缓'],
    ['pace','brisk','棋3','没爽感 不够爽 太慢 没劲 太拖沓 不过瘾 不带劲 太磨叽 利落点 再快一点'],
    ['forgiving',true,'舟3','太难 容错太低 老是失败 过不去 惩罚太重 新手友好 少点惩罚 放点水 太虐 简单点'],
    ['forgiving',false,'园3','太简单 太容易 太宽松 容错太高 没挑战性 难度太低 无脑过 难一点 严格些 加大难度'],
    ['target',3,'棋2','一局太久 太长 玩不完 缩短一局 目标太多 短一些'],
    ['target',7,'园2','太短 没玩够 不够玩 刚开始就结束 意犹未尽 久一点'],
    ['palette','mint','舟1','太暗 太压抑 亮一点 清新一点'],
    ['palette','ink','舟1','太花哨 太刺眼 素一点 颜色太多'],
  ];
  let total=0;
  for (const [key,value,id,phrases] of cases) {
    for (const phrase of phrases.split(' ')) {
      const plan = c('选路，' + phrase,[pick(id)]);
      assert.equal(plan.engine,'route',phrase);
      assert.equal(plan.params[key],value,phrase);
      assert.ok(plan.applied.some(line => line.includes(phrase)),phrase);
      total++;
    }
  }
  assert.equal(total,60);
});

import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {records} from '../../../live-catalog.mjs'
import {games,search} from '../../../explore.mjs'
import {identify} from '../../../../studio/forge/language.mjs'
import {readWish} from '../../../../studio/forge/request.mjs'
import {filterChoices,unassigned} from '../../../../studio/forge/picker.mjs'
import {titleKey,titleTerms,titleAliases} from '../../index.mjs'
import {extension} from '../index.mjs'

const additions=new Map(extension)
const rows=new Map(records.map(r=>[r.id,r]))
const names=extension.flatMap(([id,[,...names]])=>names.map(name=>({id,name})))
const original=r=>additions.has(r.id)?{...r,id:null}:r
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
test('两个目录、身份校验、旧键、精确冲突和作品总数',()=>{
  assert.equal(records.length,3341)
  assert.equal(games.length,3341)
  assert.equal(additions.size,78)
  assert.equal(names.length,110)
  const old=[],newKeys=new Map()
  let priorGaps=0,gaps=0
  for(const r of records){
    const prior=titleTerms(original(r)),current=titleTerms(r)
    for(const key of prior){
      old.push([key,r.id])
      assert.ok(current.includes(key),key)
    }
    if(!/[\p{Script=Han}]/u.test(prior.join('')))priorGaps++
    if(!/[\p{Script=Han}]/u.test(current.join('')))gaps++
    for(const key of current)if(!prior.includes(key)){
      assert.ok(!newKeys.has(key),key)
      newKeys.set(key,r.id)
    }
  }
  assert.equal(hash(old.sort()),'ea153bda81282964da9faa872ec12cbb88c545734e862616ec0da56e0142d966')
  assert.deepEqual([priorGaps,gaps,newKeys.size],[784,715,110])
  for(const [key] of old)assert.ok(!newKeys.has(key),key)
  for(const {id,name} of names){
    const r=rows.get(id), game=games.find(g=>g.id===id)
    assert.equal(additions.get(id)[0],r.en)
    assert.equal(newKeys.get(titleKey(name)),id)
    assert.ok(titleAliases(game).includes(name))
    assert.ok(!titleAliases({...r,en:r.en+' Deluxe'}).includes(name))
  }
})
test('110 个名称在百科、自由三选和三个固定分工均可选，排除项不回流',()=>{
  for(const {id,name} of names) {
    assert.equal(search(name)[0]?.id,id,name)
    assert.equal(unassigned(name)[0]?.id,id,name)
    for(const slot of [0,1,2]){
      const {matches}=filterChoices(slot,'',name)
      assert.equal(matches[0]?.row.id,id,name)
      assert.deepEqual(matches.filter(x=>x.rank===0).map(x=>x.row.id),[id],name)
    }
  }
  for(const q of ['识质存在','虚实万象']){
    const exclude=['steam-3357650']
    assert.equal(unassigned(q,{exclude}).some(r=>exclude.includes(r.id)),false)
    assert.equal(filterChoices(1,'',q,{exclude}).taken,1)
  }
})
test('660 条三参考创作，原话和书名号、三种角色均保留指定编号',()=>{
  for(const {id,name} of names)for(const form of [name,'《'+name+'》'])for(const slot of [0,1,2]){
    const titles=['《蔚蓝》','《空洞骑士》','《光遇》'],expected=['A1','A3','SKY']
    titles[slot]=form;expected[slot]=id
    const text='玩法参考'+titles[0]+'，画面借'+titles[1]+'，手感用'+titles[2]
    const w=readWish(text)
    assert.deepEqual(w.match?.ids,expected,text+' '+w.problem)
  }
})
test('旧检索变体、明确版本、括号年份、标题内标点和角色修饰',()=>{
  for(const [id,forms] of [
    ['steam-588650',['死亡细胞','重生细胞']],['D1',['文明六','Civ6']],
    ['steam-254700',['生化危机4原版','《生化危机4》原版','《生化危机4》（2005）','生化危机4：终极HD版']],
    ['jp-re4r',['生化危机4','《生化危机4》重制版']],['steam-45740',['丧尸围城2']],
    ['steam-45770',['丧尸围城2：绝密档案']],['steam-287290',['生化危機：啟示錄２']],
    ['steam-1295660',['文明七','Civ VII']],['steam-1498570',['KOF XV','拳皇15']],
    ['steam-628040',['三国志8威力加强版']],['steam-2288150',['三国志8 REMAKE']],
    ['steam-2221490',['全境封锁2']],['steam-2742830',['怪物火车2']],
    ['steam-4012810',['命运石之门 RE:BOOT']],['steam-1817230',['完美音浪那股劲']]
  ])for(const q of forms){
    const result=readWish('玩法参考'+q+'，画面借《蔚蓝》，手感用《光遇》')
    assert.deepEqual(result.match?.ids,[id,'A1','SKY'],q)
  }
  for(const q of ['《Papers, Please》','《Good Pizza, Great Pizza》','《CHAOS;HEAD NOAH》']){
    assert.equal(identify('玩法参考'+q).mentions.length,1,q)
  }
  assert.equal(identify('文明5，自动驾驶').unknown.length,0)
  assert.deepEqual(identify('玩法参考生化危机4的原版').mentions,[{id:'steam-254700',slot:0}])
  assert.equal(identify('《文明5》加《完美音浪》').mentions.length,2)
  assert.equal(identify('《文明5》和《完美音浪》做参考').mentions.length,2)
  assert.deepEqual(identify('虚实万象做玩法，完美音浪管手感，画面借动物井').mentions.map(m=>m.slot),[0,2,1])
})
test('不认领错误续作、错版、资料片或歧义短名，同一作品不得冒充两项',()=>{
  const unknown=['皇牌空战9','文明8','辐射避难所2','怪物火车3','全境封锁23','《全境封锁》2','监狱建筑师2',
    '《完美音浪》DLC','《命运石之门》0','死亡细胞重制版','拳皇13','三国志6威力加强版','死亡之屋2',
    '这是我的战争：父亲的承诺','这是我的战争：妄想欢庆','文明5：美丽新世界','《文明5》美丽新世界',
    '命运石之门：比翼恋理的爱人','全境封锁：地下世界','辐射避难所Online','《辐射避难所》Online',
    '文明5千年','逃生2分钟','画中世界观','生化危机4：逆命殊途','使命召唤：现代战争2',
    '全境封锁2：纽约军阀','文明5的美丽新世界']
  for(const q of unknown){
    const result=readWish('玩法参考'+q+'，画面借蔚蓝，手感用光遇')
    assert.ok(!result.match&&result.problem,q)
  }
  for(const q of ['《丧尸围城》','《行尸走肉》','《三国志8》','《拳皇13》','《士官长》','《光环：士官长合集2》']){
    assert.ok(identify(q).unknown.length,q)
  }
  assert.match(readWish('画面借识质存在，手感参考虚实万象').problem,/重复/)
  assert.ok(!readWish('别用识质存在，画面用虚实万象').match)
})

// Baseline coverage only. In sorted order, two probes per distinct old spelling
// (plain, quoted). Positions record prior misses without encoding titles or ids.
const oldMisses=new Set([10,14,20,154,155,224,225,338,339,396,397,1008,1009,1200,1201,1258,1259,1380,1381,1496,1497,1516,1517,1718,1719,1784,1785,1798,1799,1804,1805,1818,1819,2264,2265,2682,2683,2746,2747,2748,2749,2850,2851,3058,3059,3344,3345,3952,3953,4092,4093,4656,4657,4694,4695,4790,4791,4844,4845,5208,5209,5504,5505,5628,5629,5738,5739,5844,5845,5890,5891,6224,6225,6258,6259,6446,6447,6900,6901,6950,6951,7096,7097,7188,7189,7206,7207,7266,7267,7394,7395,7512,7513,7686,7687,7712,7713,7714,7715,7716,7717,7740,7741,7742,7743,8106,8107,8508,8509,8510,8511,8720,8721,8756,8757,8760,8761,8782,8783,8928,8929,8946,8947,9804,9805,10082,10083,10136,10137,10558,10559,10608,10609,10610,10611,10776,10777,10778,10779,10780,10781,10782,10783,10784,10785,10786,10787,10788,10789,10790,10791,10792,10793,10794,10795,10796,10797,10798,10799,10800,10801,10802,10803,10804,10805,10806,10807,10808,10809,10810,10811,10812,10813,10814,10815,10816,10817,10818,10819,10820,10821,10822,10823,10824,10825,10826,10827,10828,10829,10830,10831,10832,10833,10834,10835,10836,10837,10838,10839,10840,10841,10842,10843,10844,10845,10846,10847,10848,10849,10850,10851,10852,10853,10854,10855,10856,10857,10858,10859,10860,10861,10862,10863,10864,10865,10866,10867,10868,10869,10870,10871,10872,10873,10882,10883,10896,10897,10964,10965,11014,11015,11022,11023,11026,11027,11298,11299,11398,11399,11448,11449,11452,11453,11454,11455,11482,11483,11484,11485,11494,11495,11508,11509,11512,11513,11526,11527,11528,11529,11532,11533,11536,11537,11540,11541,11550,11551,11930,11931,12096,12097,12420,12421,12664,12698,12699,13026,13027,13028,13029,13032,13033,13034,13035,13038,13039,13040,13041,13160,13161,13182,13183,13254,13255,13262,13263,13264,13265,13280,13281,13286,13287,13292,13293,13294,13295,13776,13777,14376,14377,14656,14657,14678,14679,14785,14944,14945,15188,15189,15246,15247,15400,15518,15519,15524,15525,15546,15547,15568,15569,15610,15611,15740,15741,15972,15973,16242,16243,16344,16345,16400,16401,16512,16513,16990,16991,17021,17045,17048,17049,17056,17057,17058,17059,18174,18175,18176,18177,18366,18367,18688,18689,18800,18801,18842,18843,19238,19239,19240,19241,19246,19247,19448,19449,19456,19457,19484,19485,19520,19521,19536,19537,19596,19597,19636,19637,19680,19681,19696,19697,19752,19753,19800,19801,19812,19813,19816,19817,19830,19831,19842,19843,20230,20231,20386,20387,20556,20608,20609,21168,21169,21246,21247,21254,21255,21266,21267,21288,21289,21300,21301,21592,21593,22206,22207,22212,22213,22448,22449,22662,22663,22740,22741,22990,22991,23066,23067,23468,23469,23528,23529,23538,23539,23602,23603,23828,23829,23836,23837,23868,23869,23892,23893,23894,23895,23902,23903,23904,23905,23944,23945,23980,23981,24438,24439,25448,25449,25450,25451,25786,25787,25808,25809,25838,25839,25984,25985,25998,25999,26232,26233,26396,26397,26400,26401,27560,27561,27656,27657,27658,27659,27660,27661,27662,27663,28330,28331,28598,28599,28636,28637,28650,28651,28664,28665,28778,28779,28780,28781,28822,28823])
test('逐个重放旧名称，原先正确的定位不丢失',t=>{
  const old=new Map()
  for(const r of records)for(const n of [r.title,r.en,...titleAliases(original(r))].filter(Boolean)){
    if(!old.has(n))old.set(n,new Set())
    old.get(n).add(r.id)
  }
  const sorted=[...old.keys()].sort()
  assert.equal(hash(sorted),'c2cfcd526713003831537f1081ee9d44a2816bfa79d6a4b76ea82d6fffab66e2')
  let index=0,improved=0,prior=0
  for(const name of sorted)for(const text of [name,'《'+name+'》']){
    const {mentions,unknown}=identify('玩法参考'+text)
    const accurate=mentions.length===1&&!unknown.length&&old.get(name).has(mentions[0].id)
    if(!oldMisses.has(index)){prior++;assert.ok(accurate,text)}
    else if(accurate)improved++
    index++
  }
  t.diagnostic(JSON.stringify({oldNames:old.size,probes:index,prior,improved,now:prior+improved}))
})

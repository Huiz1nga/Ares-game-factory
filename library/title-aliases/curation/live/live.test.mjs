import test from 'node:test'
import assert from 'node:assert/strict'
import {keyHash,probeHash,beforeMisses} from './before.mjs'
import {records} from '../../../live-catalog.mjs'
import {games,search} from '../../../explore.mjs'
import {profiles} from '../../../../studio/forge/all.mjs'
import {filterChoices,unassigned} from '../../../../studio/forge/picker.mjs'
import {identify,preflightTitles} from '../../../../studio/forge/language.mjs'
import {readWish} from '../../../../studio/forge/request.mjs'
import {titleAliases,titleTerms,titleKey,spokenAliases} from '../../index.mjs'
import {extension} from '../../extension/index.mjs'
import {curation,searchOnly} from '../index.mjs'

import {createHash} from 'node:crypto'
const oldSet=new Set([...curation,...searchOnly].map(([id])=>id))
const old=r=>oldSet.has(r.id)?{...r,id:undefined}:r
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
// 这 56 条此前没有汉字名称。隐藏新表关联后须与接入前摘要完全相同。
const beforeKeys=records.flatMap(r=>titleTerms(old(r)).map(k=>[k,r.id])).sort()
const probes=records.flatMap(r=>[...new Set([r.title,r.en,...titleAliases(old(r))].filter(Boolean))].flatMap(q=>[[r.id,'玩法参考'+q],[r.id,'玩法参考《'+q+'》']]))
function findMisses(){
 const misses=[]
 for(const [i,[id,q]] of probes.entries()){
  const a=identify(q)
  if(a.unknown.length||a.mentions.length!==1||a.mentions[0].id!==id||a.mentions[0].slot!==0||a.omitted.size)misses.push(i)
 }
 return misses
}

const rows=[...curation,...searchOnly]
const names=set=>set.flatMap(([id,[,...terms]])=>terms.map(q=>[q,id]))
const ask=q=>'玩法参考'+q+'，画面用《蔚蓝》，手感借《光遇》'
const adjacent = [
  ["我的世界","console-minecraft"],["我的世界 地下城","console-minecraft-dungeons"],
  ["死或生6","jp-doa6"],["碧蓝幻想","east-granblue-fantasy"],
  ["碧蓝幻想：Relink","steam-881020"],["小偷模拟器2","steam-1332720"],
  ["乐高漫威超级英雄","steam-249130"],["未上锁的房间","phase4c-the-room"],
  ["未上锁的房间2","phase4c-the-room-two"],["未上锁的房间4：旧罪","steam-1361320"],
  ["寂静岭2","jp-silent-hill2"],["寂静岭2重制版","jp-silent-hill2-remake"],
  ["拉娜之星","steam-1608230"],["杀戮空间3","steam-1430190"],
  ["盟军敢死队起源","steam-1479730"],["沉没之城2","steam-2825860"],
  ["太空工程师2","steam-1133870"],["一起开火车2：汽笛重鸣","steam-2211170"],
  ["骑砍1","steam-48700"],["骑马与砍杀战团","steam-48700"],
  ["百战天虫W.M.D","steam-327030"],["恶魔城：多米纳斯合集","steam-2369900"],
  ["毛线小精灵2","steam-1225570"],["杀戮间3","steam-1430190"],
  ["迷室4","steam-1361320"],["地下城","east-dungeon-fighter-online"],
  ["迷室","phase4c-the-room"],
]
const shortAndFalse = [
  "让师父教徒弟过弯","先创建一名剑士","让猫在街上流浪","别在迷宫里迷失",
  "角色是案发现场的见证者","我的角色是灵媒","用手柄控制平衡球","做一场长途旅行",
  "我要飞向月球","想和家人一起开火车","扮演太空工程师","我在做烹饪模拟器",
  "玩法参考塔","玩法参考披萨","玩法参考工厂","玩法参考法老",
  "玩法参考咖啡","玩法参考像素","玩法参考原型","玩法参考小世界",
  "玩法参考最后一战","玩法参考阿尔芭","玩法参考重生","玩法参考农场",
  "玩法参考房间","玩法参考骑砍","玩法参考心跳文学部","玩法参考心跳文学部+",
  "玩法参考魔女之家","玩法参考恐怖美术馆","玩法参考混沌之脑","玩法参考网吧模拟器",
  "玩法参考怪怪水族馆","玩法参考死亡岛终极合集","玩法参考百战天虫","玩法参考刀剑神域虚空断章",
  "玩法参考小镇陷落","玩法参考原版","玩法参考雪山狼人杀","玩法参考恶魔城",
  "玩法参考沉没之城","玩法参考骑士团","玩法参考神观之梦","玩法参考皇家骑士团",
  "玩法参考猪猡的机器","玩法参考明朗","玩法参考全面战争：法老王朝","玩法参考全面战争：法老：王朝",
  "玩法参考死或生6最后一战豪华版","玩法参考杀戮空间4","玩法参考我的世界地下城3","玩法参考乐高漫威超级英雄3",
  "玩法参考未上锁的房间5","玩法参考拉娜之星3","玩法参考小偷模拟器3","玩法参考迷室5",
  "玩法参考骑马与砍杀：原版续作","玩法参考碧蓝幻想Versus：崛起2","玩法参考《妖精农场》DLC","玩法参考《网吧模拟器2》3",
  "玩法参考死亡岛：终极版DLC","玩法参考怪怪水族馆豪华版2","玩法参考拉娜之星III","玩法参考乐高漫威超级英雄三",
  "玩法参考死亡岛：终极版2","玩法参考死或生7","玩法参考《拉娜之星》3","玩法参考《全面战争：法老》王朝",
  "做一个全面战争模拟器","给我做披萨塔","我要建个像素工厂","想开个妖精农场",
  "我想办一场乐高派对","做个武装原型","我想做一个小偷模拟器","我想做个烹饪模拟器",
  "想做一个让飞船飞向月球的小游戏","玩法参考《妖精农场》","玩法参考《师父》","试试《飞向月球》",
]
const variants = [
  ["拉娜之星2",2997230],["拉娜之星二",2997230],["迷室三",456750],
  ["杀戮空间II",232090],["乐高漫威超级英雄二",647830],["我的世界 地下城II",1912410],
  ["我的世界地下城２",1912410],["刀剑神域 Re：虚空断章",638650],["寂静岭Townfall",1636440],
  ["心跳文学部Plus",1388880],["魔女之家MV",885810],["网吧模拟器二",1563180],
]


test('真实目录、百科和工作台各 3341 款，11806 个旧键与身份不变',()=>{
  const ids=records.map(r=>r.id).sort()
  assert.equal(ids.length,3341)
  assert.equal(new Set(ids).size,3341)
  for(const list of [games,profiles])assert.deepEqual(list.map(r=>r.id).sort(),ids)
  assert.equal(oldSet.size,56)
  assert.equal(names(curation).length,41)
  assert.equal(names(searchOnly).length,20)
  assert.equal(beforeKeys.length,11806)
  assert.equal(hash(beforeKeys),keyHash)
  const all=records.flatMap(r=>titleTerms(r).map(k=>[k,r.id])).sort()
  const added=new Map(names(rows).map(([q,id])=>[titleKey(q),id]))
  assert.equal(added.size,61)
  assert.deepEqual(all,[...beforeKeys,...added].sort())
  const noHan=fn=>records.filter(r=>!/\p{Script=Han}/u.test(fn(r).join(''))).length
  assert.equal(noHan(r=>titleTerms(old(r))),715)
  assert.equal(noHan(titleTerms),659)
  assert.equal(noHan(r=>[r.title,r.en,...spokenAliases(r)]),678)
  for(const [id,[en,...terms]] of rows){
    const r=records.find(r=>r.id===id)
    assert.equal(r.en,en)
    for(const term of terms){
      assert.ok(titleAliases(r).includes(term))
      assert.ok(!titleAliases({...r,en:en+' Demo'}).includes(term))
    }
  }
})

test('原目录名称遍历，接入前已能正确定位的裸名和书名号都应保持',t=>{
  assert.equal(probes.length,30848)
  assert.equal(hash(probes),probeHash)
  assert.equal(beforeMisses.size,1921)
  const current=findMisses(),lost=current.filter(i=>!beforeMisses.has(i))
  assert.deepEqual(lost.map(i=>probes[i]),[])
  t.diagnostic(JSON.stringify({checked:probes.length,retained:probes.length-beforeMisses.size,improved:beforeMisses.size-current.length,unresolved:current.length}))
})

test('新旧两批 171 个名称均在百科、自由选择和三个分工精确排首位',()=>{
  for(const [q,id] of names([...extension,...rows])){
    assert.equal(search(q)[0]?.id,id,q)
    assert.equal(unassigned(q)[0]?.id,id,q)
    for(const slot of [0,1,2]){
      const hits=filterChoices(slot,'',q).matches
      assert.equal(hits[0]?.row.id,id,q)
      assert.equal(hits[0].rank,0,q)
      assert.notEqual(hits[1]?.rank,0,q)
    }
  }
  for(const [q,id] of [...adjacent,...variants.map(([q,id])=>[q,'steam-'+id])]){
    assert.equal(search(q)[0]?.id,id,q)
    assert.equal(unassigned(q)[0]?.id,id,q)
    assert.deepEqual(identify('玩法参考'+q).mentions,[{id,slot:0}],q)
  }
})

test('20 个普通词只在主动搜索可用，短词、动词和同名短语不新增点名',()=>{
  for(const [q,id] of names(searchOnly)){
    const row=records.find(r=>r.id===id)
    assert.ok(!spokenAliases(row).includes(q))
    for(const token of [q,'《'+q+'》']){
      assert.ok(!identify(ask(token)).mentions.some(m=>m.id===id),token)
      assert.ok(!readWish(ask(token)).match?.ids.includes(id),token)
    }
    assert.ok(!unassigned(q,{exclude:[id]}).some(r=>r.id===id),q)
  }
  for(const q of shortAndFalse){
    assert.ok(!identify(q).mentions.some(m=>oldSet.has(m.id)),q)
    const request=readWish(q+'，画面用《蔚蓝》，手感借《光遇》')
    assert.ok(!request.match?.ids.some(id=>oldSet.has(id)),q)
  }
})

test('151 个共用词 × 三种分工 × 两种书写，比较实际创作结果和整句复核',t=>{
  const pending=[]
  for(const [q,id] of names([...extension,...curation]))for(const token of [q,'《'+q+'》'])for(const slot of [0,1,2]){
    const titles=['《蔚蓝》','《空洞骑士》','《光遇》'],ids=['A1','A3','SKY']
    titles[slot]=token;ids[slot]=id
    const x='玩法参考'+titles[0]+'，画面用'+titles[1]+'，手感借'+titles[2]
    const scan=identify(x),w=readWish(x)
    assert.deepEqual(scan.unknown,[],x)
    assert.deepEqual(scan.mentions,ids.map((id,slot)=>({id,slot})),x)
    assert.equal(preflightTitles(x,ids),'',x)
    if(!w.match&&w.question&&token===q){pending.push([token,slot]);continue}
    assert.deepEqual(w.match?.ids,ids,x)
  }
  assert.ok(pending.length<=3&&pending.every(([q])=>q==='死或生6：最后一战'))
  t.diagnostic('未加书名号需追问 '+JSON.stringify(pending))
})

test('328 个紧邻版本反例与 246 个冒号后缀，不回退到前面的标题',t=>{
  let rejected=0,followup=0,resolved=0
  for(const [q,id] of names(curation)){
    for(const word of [q+'99',q+'DLC',q+'续作',q+'资料片','《'+q+'》99',q+'第九代',q+'外传',q+'（2029）']){
      const x=ask(word),a=identify(x)
      assert.ok(a.unknown.length&&!a.mentions.some(m=>m.id===id),x)
      assert.ok(!readWish(x).match,x)
    }
    for(const suffix of ['：99','：续作','：旧罪','：2','：新篇','：DLC']){
      const x=ask(q+suffix),a=identify(x),w=readWish(x)
      assert.ok(!w.match?.ids.includes(id),x)
      assert.deepEqual(a.mentions.filter(m=>m.slot>0),[{id:'A1',slot:1},{id:'SKY',slot:2}],x)
      if(w.match){
        assert.equal(q+suffix,'毛线小精灵：2')
        assert.deepEqual(w.match.ids,['steam-1225570','A1','SKY'])
        assert.equal(preflightTitles(x,w.match.ids),'')
        resolved++
      }else{
        assert.ok(preflightTitles(x),x)
        if(w.problem)rejected++
        else if(w.question)followup++
        else assert.fail(x)
      }
    }
  }
  t.diagnostic(JSON.stringify({rejected,followup,resolved}))
})

test('已登记版本优先，书名号外仅显式且已登记的版本限定可合并',()=>{
  for(const [q,id] of [
    ['拉娜之星：2','steam-2997230'],['拉娜之星:II','steam-2997230'],
    ['未上锁的房间：三','steam-456750'],['恐龙危机：2','steam-4249140'],
    ['毛线小精灵：2的玩法','steam-1225570'],['我的世界：地下城：2','steam-1912410'],
    ['《生化危机4》：重制版','jp-re4r'],['《寂静岭2》重制版','jp-silent-hill2-remake'],
    ['《寂静岭2》','jp-silent-hill2'],['《生化危机4》原版','steam-254700']
  ]){
    const x=ask(q),ids=[id,'A1','SKY']
    assert.equal(preflightTitles(x,ids),'',x)
    assert.deepEqual(readWish(x).match?.ids,ids,x)
  }
  for(const q of ['《毛线小精灵》：2','《拉娜之星》2','《我的世界》：地下城2','恐龙危机：99','我的世界：地下城：9','《迷室3》：DLC','拉娜之星：III','生化危机4：2029']){
    const x=ask(q)
    assert.ok(identify(x).unknown.length,x)
    assert.ok(!readWish(x).match,x)
  }
})

test('保留画面与手感，未识别作品及版本不触发自动选中',()=>{
  for(const x of [
    '玩法：古诺希亚，画面：蔚蓝，手感：光遇',
    '玩法：古诺希亚：画面：蔚蓝：手感：光遇',
    '玩法参考《古诺希亚》，画面用《蔚蓝》，手感借《光遇》',
    '玩法：古诺希亚，画面：蔚蓝，手感：光遇，3分钟',
    '玩法参考古诺希亚，画面用蔚蓝，手感用光遇，难度：3'
  ]){
    const ids=['steam-1608290','A1','SKY']
    assert.equal(preflightTitles(x,ids),'',x)
    assert.deepEqual(identify(x).mentions,ids.map((id,slot)=>({id,slot})),x)
    assert.deepEqual(readWish(x).match?.ids,ids,x)
  }
  for(const x of ['玩法：古诺希亚，画面：蓝色，手感：丝滑','玩法：古诺希亚，画面：2D像素，手感：轻快','玩法：古诺希亚，画面：水墨，手感：平顺，3关']){
    assert.equal(preflightTitles(x),'',x)
    assert.equal(readWish(x).match?.ids[0],'steam-1608290',x)
  }
  const broken='玩法：古诺希亚：9 画面：蔚蓝 手感：光遇'
  assert.ok(preflightTitles(broken))
  assert.deepEqual(identify(broken).mentions,[{id:'A1',slot:1},{id:'SKY',slot:2}])
})

test('保留上游分句丢失的反例，供总控在候选确认前复查原话',t=>{
  const cases=[
    '玩法参考蔚蓝：王朝，画面参考空洞骑士，手感参考光遇',
    '玩法：我的世界：地下城：未知篇，画面：蔚蓝，手感：光遇',
    '玩法参考《蔚蓝》：完全未知篇，画面用空洞骑士，手感用光遇',
    '玩法参考《古诺希亚》：别的章节，画面用《蔚蓝》，手感用光遇'
  ]
  const roles=[
    '手感：古诺希亚，玩法：蔚蓝，画面：光遇',
    '玩法：古诺希亚 画面：蔚蓝 手感：光遇',
    '玩法参考《古诺希亚》，手感：光遇，画面：蔚蓝'
  ]
  let missing=0,shifted=0
  for(const x of cases){
    const w=readWish(x)
    if(w.match)missing++
    assert.ok(preflightTitles(x),x)
  }
  for(const x of roles){
    const ids=[]
    for(const {slot,id} of identify(x).mentions)ids[slot]=id
    assert.equal(new Set(ids).size,3)
    assert.equal(preflightTitles(x,ids),'')
    const proposed=readWish(x).match?.ids
    if(!proposed||proposed.join()===ids.join())continue
    shifted++
    assert.ok(preflightTitles(x,proposed),x)
  }
  t.diagnostic(JSON.stringify({missing,shifted}))
})

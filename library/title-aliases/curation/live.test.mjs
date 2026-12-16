import test from 'node:test'
import {readFileSync} from 'node:fs'
import {forExplicitSearch,needsTitleCheck} from './helpers.mjs'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {records} from '../../live-catalog.mjs'
import {curation,searchOnly} from './index.mjs'

// 在当前进程模拟共用表合并。两个手动检索入口另加仅供检索的词。
// 正式文件、注册表、题目和持久化数据均不改写。
const path = file => new URL(file,import.meta.url).href
const extension = path('../extension/index.mjs')
const aliases = path('../index.mjs')
const manual = new Set([path('../../explore.mjs'),path('../../../studio/forge/picker.mjs')])
const tag = '?af-preview'
const previous = await import('../index.mjs?af-before')
const hook = registerHooks({
  resolve(spec,ctx,next){
    const found = next(spec,ctx)
    if(found.url===extension || (found.url===aliases && manual.has(ctx.parentURL)))
      return {...found,url:found.url+tag}
    return found
  },
  load(url,ctx,next){
    if(url===extension+tag)return {format:'module',shortCircuit:true,source:`
      import {extension as old} from './index.mjs?af-before'
      import {curation} from '../curation/index.mjs'
      export const extension = [...old,...curation]
    `}
    if(url===aliases+tag)return {format:'module',shortCircuit:true,source:`
      export * from './index.mjs'
      import * as core from './index.mjs'
      import {forExplicitSearch as augment} from './curation/helpers.mjs'
      export const titleTerms=r=>core.titleTerms(augment(r))
      export const titleAliases=r=>core.titleAliases(augment(r))
    `}
    return next(url,ctx)
  }
})
async function simulation(){
  try {
    const core = await import('../index.mjs')
    const list = await import('../index.mjs?af-preview')
    const {search} = await import('../../explore.mjs')
    const {filterChoices,unassigned} = await import('../../../studio/forge/picker.mjs')
    const {identify} = await import('../../../studio/forge/language.mjs')
    const {readWish} = await import('../../../studio/forge/request.mjs')
    return {core,list,search,filterChoices,unassigned,identify,readWish}
  } finally { hook.deregister() }
}
const {core,list,search,filterChoices,unassigned,identify,readWish} = await simulation()
const rows = [...curation,...searchOnly]
const byId = new Map(records.map(r=>[r.id,r]))
const names = set=>set.flatMap(([id,[, ...words]])=>words.map(word=>[id,word]))
const ask = q=>'玩法参考'+q+'，画面用《蔚蓝》，手感借《光遇》'

const ids = new Set(byId.keys())
const newIds = new Set(rows.map(([id])=>id))
const noHan = api=>records.filter(r=>!api.titleTerms(r).some(s=>/\p{Script=Han}/u.test(s)))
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

test('逐项来源、编号和中英文全称有效，旧键无损，新键无跨作品重复', t=>{
  const evidence = readFileSync(new URL('SOURCES.md',import.meta.url),'utf8').split('\n')
  assert.equal(records.length,ids.size)
  assert.equal(rows.length,newIds.size)
  assert.ok(curation.length>=35)
  const makeIndex = api=>{
    const map = new Map()
    for(const r of records)for(const key of api.titleTerms(r)){
      if(!map.has(key))map.set(key,[])
      map.get(key).push(r.id)
    }
    return map
  }
  const before=makeIndex(previous), after=makeIndex(list)
  for(const [key,owners] of before)assert.deepEqual(after.get(key),owners,key)
  const fresh=[...after.keys()].filter(k=>!before.has(k))
  for(const key of fresh)assert.equal(after.get(key).length,1,key)
  const gaps = new Set(noHan(previous).map(r=>r.id))
  for(const [id,[en,...terms]] of rows){
    const row = byId.get(id)
    assert.equal(row?.en,en,id)
    assert.equal('steam-'+row.steamId,id)
    const url = 'https://store.steampowered.com/app/'+row.steamId+'/'
    assert.equal(row.source||row.url,url)
    const source = evidence.filter(line=>line.includes(']('+url+')'))
    assert.equal(source.length,1,id)
    assert.ok(source[0].includes('['+en+']('))
    assert.ok(source[0].split('|')[3].includes('](https://'),id)
    const wrong = {...row,en:en+' Deluxe [?]'}
    for(const term of terms){
      assert.ok(source[0].includes(term+'（'),term)
      assert.ok(list.titleAliases(row).includes(term),term)
      assert.ok(!list.titleAliases(wrong).includes(term),term)
      assert.deepEqual(after.get(core.titleKey(term)),[id])
      if(!gaps.has(id))assert.ok(previous.titleAliases(row).includes(term),'已有其他中文名 '+id)
    }
  }
  const count=part=>part.filter(([id])=>gaps.has(id)).length
  assert.equal(gaps.size-noHan(core).length,count(curation))
  assert.equal(gaps.size-noHan(list).length,count(rows))
  t.diagnostic(JSON.stringify({total:ids.size,oldGaps:gaps.size,sharedGaps:noHan(core).length,manualGaps:noHan(list).length,freshKeys:fresh.length,newlyNamed:count(rows),manualNames:names(rows).length,sharedNames:names(curation).length}))
})

test('百科、自由选择及玩法、画面、手感三栏均精确排首位',()=>{
  for(const [id,q] of names(rows)){
    assert.equal(search(q)[0]?.id,id,q)
    assert.equal(unassigned(q)[0]?.id,id,q)
    for(const slot of [0,1,2]){
      const {matches}=filterChoices(slot,'',q)
      assert.equal(matches[0]?.row.id,id,q)
      assert.equal(matches[0].rank,0,q)
      assert.notEqual(matches[1]?.rank,0,q)
    }
  }
})

test('共用词的书名号与裸名均定位，整句仅接受正确三款或明确追问',t=>{
  const pending=[]
  for(const [id,q] of names(curation)){
    for(const token of [q,'《'+q+'》']){
      const text=ask(token), scan=identify(text), wish=readWish(text)
      assert.deepEqual(scan.mentions,[{id,slot:0},{id:'A1',slot:1},{id:'SKY',slot:2}],token)
      assert.equal(needsTitleCheck(id,scan),false,token)
      if(!wish.match&&token===q&&wish.question){pending.push(q);continue}
      assert.deepEqual(wish.match?.ids,[id,'A1','SKY'],token)
    }
  }
  t.diagnostic('未加书名号并触发追问 '+JSON.stringify(pending))
  assert.ok(pending.length<=1)
  for(const [q,steamId] of variants){
    const id = 'steam-'+steamId
    assert.equal(search(q)[0]?.id,id,q)
    assert.equal(unassigned(q)[0]?.id,id,q)
    assert.deepEqual(identify('玩法参考'+q).mentions,[{id,slot:0}],q)
  }
})

test('老作品、相邻版本、原有短称保留，不挤占搜索首位',()=>{
  for(const [q,id] of adjacent){
    assert.equal(search(q)[0]?.id,id,q)
    assert.equal(unassigned(q)[0]?.id,id,q)
    assert.deepEqual(identify('玩法参考'+q).mentions,[{id,slot:0}],q)
  }
})

test('未明示的易混词及普通话语不新增点名，区分动作建议',t=>{
  const other=[]
  for(const [id,q] of names(searchOnly)){
    assert.ok(!core.titleTerms(byId.get(id)).includes(core.titleKey(q)),q)
    assert.equal(needsTitleCheck(id,identify(ask(q))),true)
    assert.ok(!identify(ask(q)).mentions.some(m=>m.id===id),q)
    assert.ok(!readWish(ask(q)).match?.ids.includes(id),q)
  }
  for(const q of shortAndFalse){
    assert.ok(!identify(q).mentions.some(m=>newIds.has(m.id)),q)
    const wish=readWish(q+'，画面用《蔚蓝》，手感借《光遇》')
    assert.ok(!wish.match?.ids.some(id=>newIds.has(id)),q)
    if(wish.match)other.push([q,wish.match.ids[0]])
  }
  t.diagnostic(JSON.stringify({negativeCases:shortAndFalse.length,other}))
})

test('伪续作与 DLC 不回退到新加的名称',t=>{
  let checked=0
  for(const [id,q] of names(curation)){
    for(const x of [q+'99',q+'DLC',q+'续作',q+'资料片','《'+q+'》99',q+'第九代',q+'外传',q+'（2029）']){
      const input=ask(x),scan=identify(input)
      assert.ok(scan.unknown.length && !scan.mentions.some(m=>m.id===id),x)
      assert.ok(!readWish(input).match,x)
      checked++
    }
  }
  t.diagnostic('明确拒绝 '+checked)
})

test('保留反例，分句造成短副标题丢失时必须复查原话',t=>{
  const counts={}
  let checked=0
  for(const [id,q] of names(curation)){
    for(const suffix of ['：99','：续作','：旧罪','：2','：新篇','：DLC']){
      const x=ask(q+suffix), scan=identify(x), wish=readWish(x)
      checked++
      if(!wish.match?.ids.includes(id))continue
      counts[suffix]=(counts[suffix]||0)+1
      assert.equal(needsTitleCheck(id,scan),true,x)
    }
  }
  t.diagnostic(JSON.stringify({checked,hostWouldUseShorterTitle:counts}))
})

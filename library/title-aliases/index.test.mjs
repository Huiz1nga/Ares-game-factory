import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../explore.mjs'
import {profiles} from '../../studio/forge/all.mjs'
import {simplified} from '../words.mjs'
import {titleKey,titleTerms,titleAliases,foldHan,hasVersionTail} from './index.mjs'

const menu = new Map(profiles.map(p=>[p.id,p]))
const index = new Map()
for(const p of profiles)for(const key of titleTerms(p)){
  if(!index.has(key))index.set(key,[])
  index.get(key).push(p.id)
}
const hits = value=>index.get(titleKey(value))||[]
test('same title identity, raw aliases and expanded terms in both catalogues',()=>{
  assert.equal(games.length,profiles.length)
  for(const g of games){
    const p=menu.get(g.id)
    assert.deepEqual(g.aliases,p.aliases)
    assert.deepEqual(titleTerms(g),titleTerms(p))
    for(const k of [g.title,g.en,...g.aliases].map(titleKey).filter(Boolean))assert.ok(index.get(k).includes(g.id))
  }
  for(const [k,v] of Object.entries(simplified))assert.equal(foldHan(k),v)
})
test('Chinese search aliases, traditional forms, punctuation and repeated English suffix',()=>{
  for(const [id,...terms] of [
    ['steam-588650','《死 亡 細胞》','重生细胞','Dead Cells™','重生細胞'],
    ['steam-787480','逆轉裁判１２３','逆转裁判 123 成步堂精选集'],
    ['steam-2187220','逆转裁判456'],['steam-881020','碧藍幻想：RELINK'],
    ['steam-2627260','忍者龍劍傳 ＩＶ','忍者龙剑传四'],['steam-208650','蝙蝠侠 · 阿卡姆骑士'],
    ['steam-1384160','罪恶装备 -奋战-','罪惡裝備：奮戰','罪恶装备：Strive'],
    ['steam-1627720','匹诺曹的谎言'],['steam-1942280','土豆兄弟'],['steam-1868140','潜水员戴夫']
  ])for(const s of terms)assert.deepEqual(hits(s),[id],s)
})
test('series, sequel and invalid versions never resolve as the unnumbered original',()=>{
  for(const [term,id] of [['碧蓝幻想','east-granblue-fantasy'],['杀戮尖塔','D5'],['杀戮尖塔Ⅱ','steam-2868840'],
    ['哈迪斯','steam-1145360'],['哈迪斯二','steam-1145350'],['空洞骑士','A3'],['空洞骑士2','steam-1030300']])
    assert.deepEqual(hits(term),[id])
  for(const name of ['死亡细胞2','重生细胞II','逆转裁判789','忍者龙剑传3','哈迪斯Ⅲ'])assert.deepEqual(hits(name),[])
  for(const s of ['二的手感','2的玩法','Ⅱ的配色','续作','重制版'])assert.equal(hasVersionTail(s),true)
  for(const s of ['一样','的手感','负责玩法',''])assert.equal(hasVersionTail(s),false)
})
test('refuse a stale identity, preserve the menu, never strip version digits',()=>{
  const row=Object.freeze({id:'steam-588650',en:'Dead Cells II',title:'Dead Cells II',aliases:Object.freeze(['old'])})
  assert.ok(!titleAliases(row).includes('死亡细胞'))
  assert.deepEqual(row.aliases,['old'])
  assert.notEqual(titleKey('NBA 2K27'),titleKey('NBA 2K26'))
  assert.notEqual(titleKey('Mega Man X'),titleKey('Mega Man 10'))
  assert.ok(!titleAliases({title:'花园 Garden 2',en:'Garden 2'}).includes('花园'))
})
test('no new ambiguous exact names introduced across the live public catalogue',()=>{
  const baseline=new Map(),seen=new Set()
  for(const p of profiles){
    const prior=[p.title,p.en,...p.aliases].map(v=>String(v??'').normalize('NFKC').toLowerCase().replace(/[\s《》：·:,，。.!！\-]/g,'')).filter(Boolean)
    for(const k of prior){
      if(!baseline.has(k))baseline.set(k,new Set())
      baseline.get(k).add(p.id)
    }
  }
  for(const owners of baseline.values())for(const a of owners)for(const b of owners)seen.add(a+'\0'+b)
  for(const [key,owners] of index)for(const a of owners)for(const b of owners)assert.ok(seen.has(a+'\0'+b),key)
})

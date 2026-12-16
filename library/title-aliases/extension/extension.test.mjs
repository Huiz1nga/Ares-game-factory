import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {extension} from './index.mjs'
import {before,after,guarded,rows,added,measure} from './compare.mjs'

const mention = (api,q) => api.identify('玩法参考'+q).mentions.map(m=>m.id)
const plain = after.speech
const allNames=(api,row)=>[row.title,row.en,...api.names.titleAliases(row)].filter(Boolean)
const uniqueKeys = new Map()
const sourceDoc = readFileSync(new URL('./SOURCES.md',import.meta.url),'utf8')
const byId = new Map(extension)
const inBook = new Map(after.book.games.map(g=>[g.id,g]))
const monitored = new Set(byId.keys())
test('作品数、身份、出处、旧表去重、英文错配回退',()=>{
  assert.equal(rows.size,3341)
  assert.equal(inBook.size,rows.size)
  assert.equal(byId.size,extension.length)
  for(const [id,[en,...aliases]] of extension){
    const r=rows.get(id), displayed=inBook.get(id)
    assert.ok(r,id)
    assert.equal(r.id,'steam-'+r.steamId)
    assert.equal(r.en,en)
    assert.equal(displayed.en,en)
    assert.equal(displayed.title,r.title)
    assert.ok(aliases.length)
    const sourceRow=sourceDoc.split('\n').filter(line=>line.includes(') '+r.steamId+' | '))
    assert.equal(sourceRow.length,1,id)
    assert.ok(sourceRow[0].includes(']('+r.url+')'),id)
    assert.ok((sourceRow[0].match(/\]\(https:\/\//g)||[]).length>=2,id)
    const prev = before.names.titleTerms(r)
    for (const name of aliases) {
      const key=before.names.titleKey(name)
      assert.ok(key && name.trim()===name)
      assert.ok(!prev.includes(key),name+' 已由旧表提供')
      assert.ok(!uniqueKeys.has(key),name+' 本批重复')
      uniqueKeys.set(key,id)
      assert.ok(sourceRow[0].includes(name),name)
      assert.ok(after.names.titleAliases(displayed).includes(name))
    }
    for(const changed of [{...r,en:r.en+' (Other edition)'},{...r,id:'unregistered'}]){
      assert.deepEqual(after.names.titleAliases(changed),before.names.titleAliases(changed))
    }
  }
})
test('全量 3341 条规范名不丢旧键，不增加任何跨作品精确冲突',()=>{
  function index(api){
    const map = new Map()
    for(const row of rows.values())for(const key of api.names.titleTerms(row)){
      if(!map.has(key))map.set(key,new Set())
      map.get(key).add(row.id)
    }
    return map
  }
  const old=index(before), now=index(after)
  for(const [key,ids] of old)for(const id of ids) assert.ok(now.get(key).has(id),key)
  for(const [key,ids] of now)if(ids.size>1)assert.deepEqual(ids,old.get(key),key)
  for(const r of rows.values())if(!monitored.has(r.id))
    assert.deepEqual(after.names.titleAliases(r),before.names.titleAliases(r))
})
test('每个新增显式名在真实百科、自由挑选、三种固定分工和口述中均可定位',t=>{
  const {summary,routes,misses}=measure()
  t.diagnostic(JSON.stringify({summary,routes}))
  assert.deepEqual(misses,[])
  for(const {id,name} of added)for(const slot of [0,1,2]){
    const {matches}=after.picker.filterChoices(slot,'',name)
    assert.deepEqual(matches.filter(m=>m.rank===0).map(m=>m.row.id),[id],name)
  }
})
test('全部原有中英文名称与别名的口述识别不变，新增派生名称也能定位',t=>{
  const names=new Set()
  let generated=0
  for(const row of rows.values()){
    const previous=allNames(before,row)
    for(const name of previous)names.add(name)
    for(const name of after.names.titleAliases(row).filter(n=>!previous.includes(n))){
      generated++
      for(const api of [plain,guarded])for(const text of [name,'《'+name+'》']){
        const v=api.identify('玩法参考'+text)
        assert.deepEqual(v.unknown,[],text)
        assert.deepEqual(v.mentions,[{id:row.id,slot:0}],text)
      }
    }
  }
  for (const name of names)for (const text of [name,'《'+name+'》']){
    const old=before.speech.identify('玩法参考'+text)
    for(const api of [plain,guarded])assert.deepEqual(api.identify('玩法参考'+text),old,text)
  }
  t.diagnostic('旧名称去重 '+names.size+'，新增含表记变体 '+generated)
})
test('同作双名、繁简、罗马数字、已存在的加长名称优先于简称',()=>{
  const cases=[
    ['生化危机4','jp-re4r'],['生化危机4重制版','jp-re4r'],['生化危机4原版',254700],
    ['生化危机4（2005）',254700],['生化危機：啟示錄２',287290],
    ['生化危机1原版',4249100],['生化危机HD',304240],
    ['丧尸围城2',45740],['丧尸围城2绝密档案',45770],
    ['洛克人遗产合集2',495050],['洛克人X遗产合集2',743900],
    ['恐龍危機',4249130],['恐龍危機二',4249140],['廢墟圖書館',1256670],
    ['空戰奇兵7 未知天際',502500],['皇牌空战8',2288340],['七龍珠 異戰2',454650],
    ['三國志IV 威力加強版',521730],['三国志8威力加强版',628040],['三国志8 REMAKE',2288150],
    ['全境封锁',365590],['全境封锁2',2221490],['怪物火车',1102190],['怪物火车2',2742830],
    ['命运石之门',412830],['命运石之门 RE:BOOT',4012810],['Civ V',8930],
    ['文明七',1295660],['文明6','D1'],['KOF XV',1498570],['拳皇13GM',3050220],
    ['光环：士官长合集',976730],['光环3','console-halo-3'],['行尸走肉最终合集',1449690]
  ]
  for(const [q,ref] of cases){
    const id=typeof ref==='number'?'steam-'+ref:ref
    for(const api of [plain,guarded])assert.deepEqual(mention(api,q),[id],q)
    assert.equal(after.book.search(q)[0]?.id,id,q)
    assert.equal(after.picker.unassigned(q)[0]?.id,id,q)
  }
  const v=guarded.identify('玩法参考识质存在，画面借废墟图书馆，手感参考《完美音浪》')
  assert.deepEqual(v.mentions,[{id:'steam-3357650',slot:0},{id:'steam-1256670',slot:1},{id:'steam-1817230',slot:2}])
  assert.deepEqual(guarded.identify('别用识质存在，画风用虚实万象').omitted,new Set(['steam-3357650']))
})
test('裸系列、其他代次、其他版本或 DLC 不能成为本批精确别名',()=>{
  const questions=['拳皇13','拳皇13 Steam Edition','KOF XIII','丧尸围城','三国志6威力加强版','三国志8','行尸走肉','皇牌空战9','空战奇兵9','监狱建筑师2','火炬之光3','命运石之门0','恐龙危机3','生化危机0 DLC','皇牌空战7 DLC','动物井续作','全境封锁3','全境封锁DLC','怪物火车3','死亡之屋2','伊苏9','文明8','光环：士官长合集DLC','生化危机','空之轨迹1']
  for(const q of questions) {
    for(const api of [plain,guarded])for(const form of [q,'《'+q+'》'])
      assert.equal(mention(api,form).some(id=>monitored.has(id)),false,form)
    assert.equal(after.picker.filterChoices(0,'',q).matches.some(m=>monitored.has(m.row.id)&&m.rank===0),false,q)
  }
})
test('保留反例。资料片、模糊词尾和书名号外版本只追问，不退回短名',t=>{
  const ambiguous=['这是我的战争：妄想欢庆','这是我的战争：父亲的承诺','文明5：美丽新世界','全境封锁：地下世界','辐射避难所Online','命运石之门：比翼恋理的爱人','文明5千年','逃生2分钟','画中世界观','《命运石之门》0','《全境封锁》2','《辐射避难所》Online','《文明5》美丽新世界']
  let base=0,withNames=0
  for(const q of ambiguous) {
    if (mention(before.speech,q).length)base++
    if (mention(plain,q).length)withNames++
    const v=guarded.identify('玩法参考'+q)
    assert.deepEqual(v.mentions,[],q)
    assert.ok(v.unknown.length,q)
  }
  t.diagnostic(JSON.stringify({ambiguous:ambiguous.length,base,withNames,guarded:0}))
  // Deliberate cost of the opt-in check. This is a plausible request, not DLC.
  assert.ok(guarded.identify('我想借完美音浪那股劲').unknown.length)
})

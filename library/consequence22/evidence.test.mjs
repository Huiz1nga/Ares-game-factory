import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {verify,sha} from '../route-bilingual19/catalog.mjs'
import {extract,decide} from './extract.mjs'
import {compare,publish} from './compare.mjs'
import {candidates,reviewCandidates} from './index.mjs'
import {relations} from './relations.mjs'
const zh='schinese',en='english'
import {consequenceWitness,reviewWitness} from './witness.mjs'
import {patterns} from './patterns.mjs'
import {positives,negatives} from './fixtures.mjs'
test('新编正例逐词按原文 UTF-16 定位，覆盖各规则实际支持的语种',()=>{
  const seen=new Set()
  for(const [locale,type,x] of positives){
    const text='🗻。'+x
    const hits=extract(text,locale)
    assert.equal(hits.length,1,x)
    const h=hits[0],part=text.slice(h.at,h.at+h.size)
    assert.equal(h.type,type,x)
    seen.add(locale+'.'+type)
    assert.ok(h.at>=3&&h.words.length>=3)
    let cursor=0
    for(const w of h.words){
      const i=part.indexOf(w,cursor)
      assert.ok(i>=cursor)
      cursor=i+w.length
    }
  }
  assert.deepEqual(seen,new Set(Object.entries(patterns).flatMap(([l,list])=>list.map(([t])=>l+'.'+t))))
  assert.deepEqual(new Set(positives.map(([l,t])=>t)),new Set(Object.keys(relations)))
})
test('保留缺少动作结果、否定、剧情、错误执行者和跨来源负例 '+negatives.length+' 条',()=>{
  assert.deepEqual(negatives.filter(([l,x])=>extract(x,l).length),[])
  for(const [locale,x] of [[zh,null],[en,{}],['other',positives[0][2]]])assert.deepEqual(extract(x,locale),[])
})
test('对每个正例反转主语和否定，禁止引用被撤回的描述',()=>{
  const failures=[]
  for(const [l,,x] of positives){
    const prefixes=l===zh?['NPC负责','不支持以下功能：','旁白：','尚未实现：','玩家只能旁观：','系统会自动','假设以后可以','演示画面：','禁止：\n- ']:
      ['A bot will ','The player cannot ','A narrator says: ','A cutscene: ','Unimplemented: ','Watch them ','Imagine: ','Trailer: ','Disabled:\n- ']
    const suffix=l===zh?'该操作已取消。':' This feature was removed.'
    for(const t of [...prefixes.map(p=>p+x),x+suffix]){
      if(extract(t,l).length)failures.push(t)
    }
  }
  assert.deepEqual(failures,[])
})
test('原文复述只计一次，跨语明确撤回优先，半句不能合并',()=>{
  const doc=(locale,text)=>({locale,text,digest:sha(text)})
  const enText='Use a roll to evade the opponent’s strike.',zhText='你可以用侧移来避开对手的攻势。'
  const hit=decide([doc(en,enText),doc(zh,zhText+zhText)])
  assert.equal(hit.raw.length,3)
  assert.equal(hit.selected.length,1)
  assert.equal(hit.selected[0].locale,zh)
  assert.equal(decide([doc(zh,zhText),doc(en,'You cannot dodge.')]).selected.length,0)
  assert.equal(decide([doc(en,enText),doc(zh,'不能手动闪避。')]).selected.length,0)
  assert.equal(decide([doc(zh,'每次行动都要消耗干粮，'),doc(zh,'长途旅行会持续地消耗这些补给。')]).selected.length,0)
})
test('既有同一键、同一片段及相同底层操作均拒绝重复',()=>{
  const h={type:'sprint',locale:zh,at:9,size:6,digest:'same'}
  assert.equal(publish(compare(h,[])),true)
  assert.equal(publish(compare(h,['traverse.pulse'])),false)
  assert.equal(publish(compare(h,['traverse.switch'])),false)
  assert.equal(publish(compare(h,[],[{engine:'traverse',pattern:'pulse'}])),false)
  assert.equal(publish(compare(h,[],[{store:{digest:'same',locale:zh,evidence:[{at:10,size:3}]}}])),false)
  assert.equal(publish(compare({type:'lanes'},['pulse.pulse'])),true)
  assert.equal(publish(compare({type:'forecast'},['tactics.sweep'])),true)
})
test('跨真实产品交换见证、错放槽位及宿主标签拼接不能误认',()=>{
  const pairs=records.flatMap(r=>candidates(r).map(v=>[r,v]))
  let swapped=0
  for(const [r,v] of pairs)for(const [other,w] of pairs){
    if(r.id===other.id)continue
    assert.deepEqual(consequenceWitness(r,0,w),[])
    assert.deepEqual(consequenceWitness(r,0,{...v,store:w.store}),[])
    assert.deepEqual(consequenceWitness(r,1,v),[])
    assert.deepEqual(consequenceWitness(r,2,v),[])
    swapped++
  }
  assert.ok(swapped>0)
})
test('离线证据核对同商品、语种、名称及摘要，拒绝伪造和错误桥接',()=>{
  const r={steamId:31,title:'雨桥集市',en:'Rainbridge Market',aliases:[]}
  function mock(lang,name,id=31){
    const summary='🌿',description='A field.'
    return {lang,name,id,summary,description,digest:sha([name,summary,description].join('\n'))}
  }
  const source=mock(en,r.en),translation=mock(zh,'其他地区名称')
  assert.equal(verify(r,en,source).split,2)
  assert.equal(verify(r,en,{...source,summary:'new text'}),null)
  assert.equal(verify(r,en,{...source,description:'new description'}),null)
  assert.equal(verify(r,en,{...source,digest:'0'.repeat(64)}),null)
  assert.equal(verify(r,en,mock(en,r.en,32)),null)
  assert.equal(verify(r,en,mock(zh,r.title)),null)
  assert.equal(verify(r,en,mock(en,'Different')),null)
  assert.equal(verify(r,zh,translation),null)
  assert.equal(verify(r,zh,translation,mock(en,r.en,32)),null)
  assert.equal(verify(r,zh,translation,source).bridge,source.digest)
})
test('全库接口对照，来源与位置不串档，建议独立可变，不写评分和其他角色',()=>{
  const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
  const coverage=read('coverage.json')
  const prior=new Map(read('baseline.json').items.map(([s,k,b,keys])=>[s,keys]))
  let n=0
  for(const r of records){
    const before=JSON.stringify(r)
    const set=candidates(r)
    assert.equal(before,JSON.stringify(r))
    if(!set.length)continue
    const ids=new Set()
    for(const v of set){
      assert.ok(!ids.has(v.rule))
      ids.add(v.rule)
      const key=v.engine+'.'+v.pattern
      assert.equal(v.extractor,'localized')
      for(const k of ['kind','proof','rank','score','decision','world','feel','tempo','grade'])assert.ok(!(k in v))
      assert.ok(!prior.get(stamp(r)).includes(key))
      const link=coverage.links.find(x=>x.stamp===stamp(r)&&x.key===key&&publish(x.change))
      assert.equal(link.digest,v.store.digest)
      assert.equal(link.locale,v.store.locale)
      assert.equal(v.store.appid,r.steamId)
      assert.equal(v.source,r.url+'?l='+link.locale)
      assert.equal(v.rule,(link.locale===en?'en':'zh')+'.consequence22.'+link.type)
      assert.deepEqual(v.store.evidence,[{code:v.rule,at:link.at,size:link.size}])
      const original=candidates(r)
      v.witness.words[0]='伪造'
      v.store.evidence[0].at++
      v.cues.push('编辑')
      assert.deepEqual(candidates(r),original)
      n++
    }
    for(const patch of [{steamId:r.steamId+1},{url:'invalid'},{id:r.id+'x'},{title:r.title+'x'},{summary:'改'},{aliases:null}]){
      assert.deepEqual(candidates({...r,...patch}),[])
    }
  }
  assert.ok(n>0&&n===coverage.menu.links)
})
test('默认入口和来源校验同时隔离缺少工作台解释的返航项',()=>{
  let pending=0
  for(const r of records)for(const v of reviewCandidates(r)){
    assert.deepEqual(reviewWitness(r,0,v),v.witness.words)
    if(v.engine==='expedition'){
      assert.ok(!candidates(r).some(x=>x.rule===v.rule))
      assert.deepEqual(consequenceWitness(r,0,v),[])
      pending++
    }else assert.deepEqual(consequenceWitness(r,0,v),v.witness.words)
  }
  assert.ok(pending>0)
})

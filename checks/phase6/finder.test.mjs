import assert from 'node:assert/strict'
import test from 'node:test'
import {feed,labels,lookup} from '../../studio/highlights/model.mjs'
import {clipCode,clipSearch} from '../../studio/highlights/finder.mjs'
import {moments} from '../../studio/highlights/moments.mjs'
import {receiptFor,receiptLine} from '../../studio/highlights/portable/notice.mjs'
import {takeOver} from '../../studio/highlights/takeover.mjs'
import {readFile} from 'node:fs/promises'
import {coachFor} from '../../studio/forge/coach.mjs'
const shorts={settle:'建城',merge:'消除',workshop:'开店'}
const find=clipSearch(feed,labels,shorts,moments)
test('片号由录像决定，与位置、创作者名和筛选无关',()=>{
  const reverse=clipSearch(feed.toReversed(),labels,shorts,moments)
  assert.notEqual(feed.indexOf(lookup.get('clip-41'))+1,41)
  for(const p of feed){
    for(const variant of [p.id,clipCode(p.id),'第'+clipCode(p.id)+'条','#'+clipCode(p.id),String(Number(clipCode(p.id)))]){
      assert.deepEqual(find(variant),[p])
      assert.deepEqual(reverse(variant),[p])
    }
    assert.ok(find(p.caption).includes(p),p.id)
    assert.ok(find(p.channel.name).includes(p))
  }
  assert.equal(find('　０４１ ').at(0)?.id,'clip-41')
  assert.equal(find('Clip-9').at(0)?.id,'clip-09')
  for(const nonsense of ['clip-0','9999','。','/','不可能存在的剧本','constructor','<img onerror=alert>'])assert.equal(find(nonsense).length,0)
})
test('支持跨词、当前玩法、画面、接手动作和团队栏目组合检索',()=>{
  for(const [text,id] of [['建城 水塔','41'],['梨，七连消','92'],['信箱 右边灯','93'],['杯 果汁','89'],['光圈 左跳','94']]){
    assert(find(text).some(x=>x.id==='clip-'+id),text)
  }
  assert.equal(find('险处接手').length,moments.size)
  assert.equal(find(' ').length,feed.length)
  assert.deepEqual(find('水塔 霓虹 果汁'),[])
})
test('附上设置节选时拒绝自由文字和跨游戏来源',()=>{
  const now=lookup.get('clip-89').config
  assert.equal(receiptFor(now,now),null)
  assert.equal(receiptFor({...now,engine:'settle',world:'neon'},now),null)
  assert.equal(receiptFor({...now,world:'<b>名字</b>',difficulty:42,challenge:1},now),null)
  const before={...now,world:'neon',feel:'weight',difficulty:'easy',pattern:'sweep',challenge:'decision',
    title:'不应收录',history:['旧版'],url:'https://invalid.test',seed:1,look:'ember'}
  const note=receiptFor(before,now)
  assert.deepEqual(note,{world:'neon',feel:'weight',difficulty:'easy',pattern:'sweep',challenge:1})
  const rules={sweep:{verb:'旧'},pulse:{verb:'新'},switch:{verb:'另一种'}}
  assert.match(receiptLine(note,now,rules),/玩法 旧 → 新.*场景 夜色都市 → 水墨江山.*操控 惯性 → 平顺.*难度 轻松 → 标准.*进阶 开启 → 关闭/)
  assert.equal(receiptLine({world:'__proto__',challenge:'anything'},now,rules),'')
})
test('巡灯低油仍能看见方向，刹停出现一条稳定提示，点灯优先，途中只读观察',async()=>{
  const p=lookup.get('clip-90')
  const timeline=JSON.parse(await readFile(new URL('../../studio/highlights/season13/timeline.json',import.meta.url),'utf8'))
  const {createScene}=await import('../../production/forge/traverse/index.mjs')
  const {scene}=takeOver(createScene,p,timeline,(moments.get(p.id).frame+.5)/30)
  const coach=coachFor('traverse')
  const first=scene.snapshot(),safe=structuredClone(first)
  const get=s=>coach(p.config,s,'playing')
  assert.equal(coach(p.config,first,'paused'),null)
  assert.match(get({...first,fuel:1}).text,/灯油 1\/\d+ · 按[↓↑←→]/)
  assert.match(get({...first,hint:'已补灯油，去金灯旁停步'}).text,/已补灯油.*按[↓↑←→]/)
  assert.deepEqual(first,safe)
  const stop=[],seen=[]
  for(let i=0;i<100;i++){
    scene.step(1/60,{down:i<52})
    const s=scene.snapshot(),tip=get(s)
    if(tip?.kind==='stop')stop.push(tip.text)
    if(tip?.kind)seen.push(tip.kind)
  }
  assert(stop.length>1)
  assert.deepEqual([...new Set(stop)],['松手，等停稳。'])
  assert(seen.includes('lighting'))
  assert.equal(scene.snapshot().score,1)
})

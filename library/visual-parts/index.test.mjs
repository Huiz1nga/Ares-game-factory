import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {lighting} from '../../fusion/weave/color.mjs'
import {inspectScene,motifs} from './extract.mjs'
import {veto} from './guard.mjs'
import {articleValid,sourceOf,digest} from './corpus.mjs'
import {sceneryFor} from './index.mjs'
import {rows} from './facts.mjs'

const read = name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
const stats=read('stats.json')
function infer(art=[],summary='',english='',body=''){
  const r={art,summary}, a={summary:english,description:body}
  const result=inspectScene(r,a), x=result.choice
  return x&&!veto(r,a,x)?motifs[x.code]:null
}

test('object and visible location, independent of technique or hue',()=>{
  for(const [tag,motif] of [
    ['村外的雪岭','alpine'],['白雪覆盖的群峰','alpine'],['雾中山林','ink'],['层峦叠嶂','ink'],
    ['都市天际线','neon'],['旧城街区','neon'],['荒原','dusk'],['无尽沙丘','dusk']
  ])assert.equal(infer([tag]),motif,tag)
  for(const [text,motif] of [
    ['Walk among snow-capped peaks.','alpine'],['Climb the frozen mountains.','alpine'],
    ['Step into misty forests.','ink'],['Travel across mountain ranges.','ink'],
    ['Cross the urban streets.','neon'],['Soar over a city skyline.','neon'],
    ['Roam across the desert.','dusk'],['Travel through dry wastelands.','dusk']
  ])assert.equal(infer([], '', text),motif,text)
})
test('no inference from titles, weather, techniques, time or color',()=>{
  for(const tag of ['前卫科幻','未来','赛博朋克','夜色霓虹','城市经营','都市传说','雪地','冰雪荒原',
    '冰原','雪夜','海边','水面','河岸','海岸森林','热带雨林','水墨山川','水墨江山','水墨画','蓝紫灯光','城市灯火','风沙特效']){
    assert.equal(infer([tag]),null,tag)
  }
  const mock={title:'都市街区',en:'Snow-capped peaks',aliases:['雪山'],play:['穿过沙漠'],genre:'雾林',art:['像素图形']}
  assert.equal(inspectScene(mock).choice,null)
  for(const text of ['Visit the beautiful coast in the future.','See rolling hills.','Follow a river to the sea.','In a futuristic world with bright neon lights.','A cold night on the ice.'])assert.equal(infer([],'',text),null,text)
})
test('context, negation, merchandise, verb, indirect references and scene scale',()=>{
  for(const text of ['没有雪山。','穿越的并非沙漠。','前作里出现过城市街道。','收集刻有雪山的徽章。','他们讲述都市传说。','《雪山》原声。','冰原荒原'])assert.equal(infer([],text),null,text)
  for(const text of [
    'Explore the city streets in a future update.','No snowy mountains are visible.',
    'The trailer features a city skyline.','Walk through a desert island.',
    'Do not desert your team.','A poster of a desert hero.','Memories of misty forests.',
    'Fight the desert kings.','Living in an apartment in the skyscrapers.',
    'Find the ruins buried beneath the dunes.','Enter a room with pictures of a cityscape.',
    'Walk down the streets of a coastal village.','Visit the frozen wasteland.',
    'Choose from a desert costume.','Walk into Misty Valley.'
  ])assert.equal(infer([],'',text),null,text)
})
test('incompatible places abstain before choosing a primary',()=>{
  assert.equal(infer(['雪山','城市街道']),null)
  assert.equal(infer(['沙漠丛林']),null)
  assert.equal(infer(['雪山'],'进入荒原'),null)
  assert.equal(infer(['村落'],'走过街巷'),null)
  assert.equal(infer(['远山'],'','Explore the desert.'),null)
  assert.equal(infer([],'从雪山到沙漠'),null)
  assert.equal(infer([], '', 'Cross the desert and explore underwater caves in the sea.'),null)
  assert.equal(infer(['城市街区','城市天际线'],'在都市屋顶探索'),'neon')
})
test('offsets locate the original field, never normalized prose',()=>{
  const z='停下。🧭绕过沙丘。'
  const a={summary:'⛰️.',description:'Continue. Walk into the foggy woods.'}
  const r={art:['写实','旧城街巷'],summary:'进入城市街道。'}
  const art=inspectScene(r).choice
  assert.equal(art.at,1)
  assert.equal(art.size,r.art[1].length)
  const zh=inspectScene({summary:z}).choice
  assert.equal(zh.at,z.indexOf('沙丘'))
  assert.equal(zh.size,2)
  const en=inspectScene({},a).choice
  assert.equal(en.at,(a.summary+'\n'+a.description).indexOf('foggy woods'))
  assert.equal(en.size,'foggy woods'.length)
  assert.equal(en.body,true)
})
test('cache binding requires title, app, language, digest and official source',()=>{
  const r={steamId:123,en:'Example',url:'https://store.steampowered.com/app/123/'}
  const a={id:123,name:'Example™',lang:'english',summary:'Short',description:'Details'}
  a.digest=digest([a.name,a.summary,a.description].join('\n'))
  assert.ok(articleValid(r,a))
  for(const bad of [{id:1},{lang:'german'},{summary:'changed'},{description:''},{digest:'wrong'}])assert.ok(!articleValid(r,{...a,...bad}))
  assert.ok(!articleValid({...r,en:'Different'},a))
  for(const url of ['https://store.steampowered.com/app/1234/','https://example.com/','http://www.playstation.com/','https://www.playstation.com.example.org/','https://x@www.playstation.com/'])assert.equal(sourceOf({...r,url},'art'),null)
  assert.equal(sourceOf(r,'store'),r.url)
})
test('catalog coverage, clean return value, fresh results, color and camera preserved',()=>{
  const seen=new Set(), distribution={}, trace=new Map(read('trace.json').rows.map(row=>[row[0],row]))
  let eligible=0,different=0
  for(const r of records){
    const before=lighting(r)
    if(before)eligible++
    const x=sceneryFor(r)
    if(!x)continue
    assert.ok(before)
    assert.equal(seen.has(r.id),false)
    seen.add(r.id)
    assert.deepEqual(Object.keys(x).sort(),['cue','evidence','motif','source','summary'])
    assert.ok(['alpine','ink','neon','dusk'].includes(x.motif))
    const {field,at,size}=x.evidence
    assert.ok(['art','summary','store'].includes(field))
    assert.ok(Number.isSafeInteger(at)&&at>=0&&Number.isSafeInteger(size)&&size>0)
    const [,origin,hash,span]=trace.get(r.steamId)
    assert.equal(field,origin.split('.')[0])
    assert.equal(x.source,sourceOf(r,field))
    assert.match(hash,/^[a-f0-9]{64}$/)
    if(field!=='store'){
      assert.equal(hash,digest(JSON.stringify(r[field])))
      assert.equal(span,digest(field==='art'?r.art[at]:r.summary.slice(at,at+size)))
    }
    assert.ok(x.cue&&x.summary.includes('光色另取')&&x.summary.includes('镜头和视角'))
    distribution[x.motif]=(distribution[x.motif]??0)+1
    if(before.world!==x.motif)different++
    x.evidence.at=-1
    assert.equal(sceneryFor(r).evidence.at,at)
    assert.deepEqual(before,lighting(r))
  }
  assert.equal(eligible,2783)
  assert.equal(seen.size,rows.length)
  assert.equal(trace.size,rows.length)
  assert.equal(seen.size,stats.status.accepted)
  assert.equal(different,stats.differentFromColorDefault)
  assert.deepEqual(distribution,stats.motif)
})
test('no fabricated or stale catalog result and no game-specific lookup by title',()=>{
  const r=records.find(r=>sceneryFor(r))
  const clone=Object.freeze({...r,art:Object.freeze([...r.art])})
  assert.deepEqual(sceneryFor(r),sceneryFor(clone))
  for(const bad of [null,undefined,{},false,{id:r.id,steamId:r.steamId},{...r,id:'UNKNOWN'},
    {...r,steamId:r.steamId+1},{...r,title:'unknown'},{...r,art:[...r.art,'新环境']},{...r,url:'https://example.com/'}]){
    assert.equal(sceneryFor(bad),null)
  }
})
test('preserved calibration audit agrees with the shipped table',()=>{
  const review=read('review.json'), counts=review.counts
  const total=o=>Object.values(o).reduce((a,b)=>a+b,0)
  assert.equal(total(counts.initial),total(counts.retained)+total(counts.vetoed))
  assert.equal(total(counts.retained),rows.length)
  assert.equal(total(counts.vetoed),stats.status.veto)
  assert.equal(review.size,total(counts.abstain)+total(counts.initial))
  assert.equal(new Set(review.entries.map(x=>x[1])).size,review.size)
  assert.equal(counts.retained.X||0,0)
})

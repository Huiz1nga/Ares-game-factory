import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {digest, frameName, screenInfo, endpoint, acceptsName, products} from './source.mjs'
import {checkMeta, checkSample} from './build.mjs'
import {measure} from './measure.mjs'
import {paletteFor} from './index.mjs'

const load = name => readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const proof = JSON.parse(load('manifest.json'))
const stats = JSON.parse(load('summary.json'))
const fake = {id:'fixture',steamId:89,title:'灰塔',en:'Grey Tower',aliases:['Gray Tower']}
const frame = {filename:'steam/apps/89/ss_'+'a'.repeat(40)+'.jpg?t=123', ordinal:1}
const listing = {id:89,appid:89,store_url_path:'app/89/grey_tower/',name:'Grey Tower™',
  success:1,visible:true,item_type:0,screenshots:{all_ages_screenshots:[frame]}}
const info = changes => screenInfo(fake,{...listing,...changes})

test('公开、同应用、同名称才接收。异版和无法核实的名称留空',()=>{
  assert.equal(info({}).state,'ready')
  assert.equal(info({name:'Gray-Tower'}).state,'ready')
  for (const changes of [{name:'Grey Tower II'}, {name:'Grey Tower Demo'}, {name:''},
    {id:890},{appid:8},{store_url_path:'app/890/'},{store_url_path:25}]) {
    assert.equal(info(changes).state,'identity')
  }
  for (const changes of [{success:0},{visible:false},{visible:undefined},{item_type:1},
    {unavailable_for_country_restriction:true},{requires_login:true},{is_age_gated:true},
    {age_restricted:true},{is_adult_only:true},{hidden:true},{unlisted:true},{restricted:true},
    {content_descriptorids:[3]},{content_descriptorids:[4]}]) {
    assert.equal(info(changes).state,'unavailable')
  }
})

test('全年龄列表外、成熟列表重叠、跨应用、非截图、非 JPEG 或附带其它参数时拒绝',()=>{
  assert.equal(info({screenshots:{mature_content_screenshots:[frame]}}).state,'no-public-screen')
  const state = info({screenshots:{all_ages_screenshots:[frame],mature_content_screenshots:[
    {...frame,filename:frame.filename.replace('123','999')}]}})
  assert.equal(state.state,'unverified-path')
  assert.ok(frameName(89,'steam/apps/89/0000000011.jpg'))
  assert.ok(frameName(89,'steam/apps/89/'+'f'.repeat(40)+'/ss_'+'c'.repeat(40)+'.jpg'))
  for (const name of ['steam/apps/89/header.jpg','steam/apps/89/capsule_616x353.jpg',
    'https://example.invalid/0000000011.jpg','steam/apps/89/../0000000011.jpg',
    frame.filename+'&next=1',frame.filename.replace('.jpg','.png'),frame.filename.replace('89/','88/')]) {
    assert.equal(frameName(89,name),false)
  }
  assert.equal(frameName('.*',frame.filename),false)
  const frames = [4,2,1,3,2].map(i=>({filename:'steam/apps/89/000000000'+i+'.jpg',ordinal:i}))
  assert.deepEqual(info({screenshots:{all_ages_screenshots:frames}}).frames.map(f=>f.ordinal),[1,3,4])
})

function synthetic(bands) {
  const histogram = Array(256).fill(0), bins = new Map()
  let n = 0, light = 0, chroma = 0, warm = 0
  for (const [r,g,b,count] of bands) {
    const y = 2126*r + 7152*g + 722*b
    const bin = (r>>3)<<10 | (g>>3)<<5 | (b>>3)
    n += count
    histogram[Math.round(y/10000)] += count
    bins.set(bin,(bins.get(bin)||0)+count)
    light += count*y
    chroma += count*(Math.max(r,g,b)-Math.min(r,g,b))
    warm += count*(r-b)
  }
  return {width:80,height:50,n,light,chroma,warm,histogram,edge:[0,0],bins:[...bins].sort((a,b)=>a[0]-b[0]).flat()}
}
const neutral = synthetic([[8,8,8,1200],[128,128,128,1600],[248,248,248,1200]])
test('三色按亮度分组，色度冷暖使用量化前的像素总和',()=>{
  const channels = synthetic([[0,255,0,1200],[255,0,0,1600],[0,0,255,1200]])
  assert.deepEqual(measure(channels),{
    colors:['#0000ff','#ff0000','#00ff00'],light:.3213,chroma:1,contrast:.6431,temperature:.1})
  assert.deepEqual(measure(neutral),{
    colors:['#080808','#848484','#ffffff'],light:.502,chroma:0,contrast:.9412,temperature:0})
  const cool = synthetic([[0,0,255,1600],[255,0,0,1200],[0,255,0,1200]])
  assert.equal(measure(cool).temperature,-.1)
  const low = measure(synthetic([[24,24,24,3400],[56,56,56,400],[122,122,122,200]]))
  assert.equal(low.colors[0], low.colors[1])
})
test('无效尺寸、伪造的直方图、空白图与色度越界均拒绝',()=>{
  for (const patch of [{n:4001},{edge:[1,0]},{width:160},{height:70},{warm:1},{chroma:2e6},{light:0},
    {bins:[0,1200,0,1600,1,1200]},{bins:[0,1200,1,1600,2,1200]},{histogram:Array(256).fill(0)}]) {
    assert.throws(()=>measure({...neutral,...patch}),/Invalid measurement/)
  }
  assert.throws(()=>measure(synthetic([[0,0,0,3800],[128,128,128,100],[200,200,200,100]])))
})
test('从元数据到摘要的应用、序号、标题和缩略图链接均须一致',()=>{
  const meta = {id:89,country:'XX',at:'2026-01-01T00:00:00Z',responseDigest:digest('ok'),...info({})}
  const row = {id:89,ordinal:1,key:meta.key,at:meta.at,version:1,state:'measured',bytes:480,sha:digest('test'),stats:neutral,
    sourceHash:digest('https://shared.akamai.steamstatic.com/store_item_assets/'+frame.filename.replace('.jpg','.116x65.jpg'))}
  checkMeta(fake,meta,{country:'XX'})
  assert.deepEqual(checkSample(meta,row),measure(neutral))
  assert.throws(()=>checkMeta(fake,{...meta,key:digest('unrelated')},{country:'XX'}))
  assert.throws(()=>checkMeta(fake,meta,{country:'YY'}))
  for (const patch of [{id:9},{ordinal:2},{sourceHash:digest('unrelated')},{sha:''},{bytes:131073},{version:2}]) {
    assert.throws(()=>checkSample(meta,{...row,...patch}))
  }
})
test('全库逐条复验应用和名称、来源、精度范围、色序、唯一图像及未收录记录',()=>{
  assert.equal(stats.factsSHA256,digest(load('facts.mjs')))
  assert.equal(stats.manifestSHA256,digest(load('manifest.json')))
  assert.equal(proof.endpoint,endpoint)
  assert.equal(stats.covers,0)
  assert.equal(stats.catalog,records.length)
  assert.equal(stats.steam,products.length)
  assert.equal(stats.screens,stats.samples.measured)
  const index = new Map(proof.evidence.map(x=>[x[0],x]))
  const skipped = new Map(proof.skipped)
  assert.equal(index.size,stats.screens)
  assert.equal(skipped.size + index.size,products.length)
  const digests = new Set(), urls = new Set()
  const hash = /^[a-f0-9]{64}$/
  let matched = 0
  for (const record of records) {
    const out = paletteFor(record)
    const app = record.steamId
    if (!index.has(app)) {
      assert.equal(out,null)
      if (app) assert.ok(skipped.has(app))
      continue
    }
    matched++
    assert.ok(!skipped.has(app))
    const [,key,batch,ordinal,urlHash,w,h,bytes,l,t,count] = index.get(app)
    assert.ok(acceptsName(record,key))
    assert.match(proof.batches[batch][1],hash)
    assert.ok(Number.isInteger(ordinal) && ordinal>=0 && Number.isSafeInteger(count) && count>0)
    assert.match(urlHash,hash)
    assert.ok(w<=116 && h<=66 && (w-2*l)*(h-2*t)>=1500 && bytes>=400 && bytes<=131072)
    assert.equal(out.kind,'screens')
    assert.equal(out.samples,1)
    assert.equal(out.source,'https://store.steampowered.com/app/'+app+'/')
    assert.match(out.digest,hash)
    urls.add(urlHash)
    digests.add(out.digest)
    assert.equal(out.colors.length,3)
    let last = -1
    for (const color of out.colors) {
      assert.match(color,/^#[0-9a-f]{6}$/)
      const v = parseInt(color.slice(1),16)
      const y = 2126*(v>>16)+7152*(v>>8&255)+722*(v&255)
      assert.ok(y>=last)
      last = y
    }
    for (const v of [out.light,out.chroma,out.contrast]) assert.ok(Number.isFinite(v) && v>=0 && v<=1)
    assert.ok(Number.isFinite(out.temperature) && Math.abs(out.temperature)<=1)
  }
  assert.equal(matched,index.size)
  assert.equal(Object.values(stats.nameMatches).reduce((a,b)=>a+b,0),matched)
  assert.equal(stats.noSteamID + matched + skipped.size, records.length)
  for (const [reason,n] of Object.entries({...stats.metadata,...stats.samples})) {
    if (reason==='ready' || reason==='measured') continue
    assert.equal(proof.skipped.filter(([,why])=>why===(reason==='absent'?'missing-statistics':reason)).length,n)
  }
  assert.equal(digests.size,matched)
  assert.equal(urls.size,matched)
})
test('查询必须同时命中百科 id 和 Steam 编号，调用方改变结果不会污染后续查询',()=>{
  const r = records.find(x=>paletteFor(x))
  assert.ok(r)
  for (const other of [null,{},r.id,{id:r.id},{...r,id:'missing'},{...r,steamId:String(r.steamId)},{...r,steamId:r.steamId+1}]) {
    assert.equal(paletteFor(other),null)
  }
  const out = paletteFor(r)
  out.colors[0] = 'polluted'
  out.kind = 'cover'
  assert.notEqual(paletteFor(r).colors[0],'polluted')
  assert.equal(paletteFor(r).kind,'screens')
})

test('跨场景抽查与主表分开，样本编号、层次、独立摘要与变化幅度可复算',()=>{
  const audit = JSON.parse(load('validation.json'))
  const table = new Map(records.map(r=>[r.steamId,paletteFor(r)]))
  assert.equal(audit.verified,stats.screens)
  const pool = proof.evidence.filter(row=>row[10]>1).sort((a,b)=>table.get(a[0]).light-table.get(b[0]).light||a[0]-b[0])
  assert.equal(pool.length,audit.eligible)
  const first = new Map(proof.evidence.map(x=>[x[0],x]))
  const ids = new Set(), hashes = new Set([...table.values()].filter(Boolean).map(r=>r.digest))
  const links = new Set(proof.evidence.map(x=>x[4]))
  const differences = {light:[],chroma:[],contrast:[],temperature:[]}
  let changed = 0
  for (const [q,app,ordinal,source,image,...metrics] of audit.pairs) {
    assert.ok(Number.isInteger(q) && q>=1 && q<=4)
    const from = Math.floor((q-1)*pool.length/4)
    const end = Math.floor(q*pool.length/4)
    assert.ok(pool.slice(from,end).some(row=>row[0]===app))
    assert.equal(ids.has(app),false)
    assert.ok(first.get(app)[3]<ordinal)
    assert.match(source,/^[a-f0-9]{64}$/)
    assert.match(image,/^[a-f0-9]{64}$/)
    assert.ok(!hashes.has(image) && !links.has(source))
    assert.equal(metrics.length,4)
    ids.add(app)
    links.add(source)
    hashes.add(image)
    const p = table.get(app)
    Object.keys(differences).forEach((k,i)=>{
      assert.ok(Number.isFinite(metrics[i]) && metrics[i] <= 1 && metrics[i]>=(i===3?-1:0))
      differences[k].push(Math.round(Math.abs(metrics[i]-p[k])*10000)/10000)
    })
    if (p.temperature*metrics[3]<0 && Math.min(Math.abs(p.temperature),Math.abs(metrics[3]))>=.04) changed++
  }
  assert.equal(audit.oppositeTemperatureBeyond004,changed)
  assert.equal(audit.lightDeltaAtLeast015,differences.light.filter(d=>d>=.15).length)
  assert.equal(ids.size,audit.measured)
  assert.equal(audit.measured+audit.skipped.length,audit.requested)
  assert.equal(audit.requested,48)
  for (const [name,ds] of Object.entries(differences)) {
    ds.sort((a,b)=>a-b)
    const middle = Math.floor(ds.length/2)
    const median = ds.length%2 ? ds[middle] : (ds[middle-1]+ds[middle])/2
    assert.ok(Math.abs(audit.absoluteShift[name].median-median)<1e-8)
    assert.equal(audit.absoluteShift[name].p90,ds[Math.ceil(ds.length*.9)-1])
    assert.equal(audit.absoluteShift[name].max,ds.at(-1))
  }
})

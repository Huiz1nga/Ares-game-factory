import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as module from './index.mjs'
import {available,games} from '../../../fusion/weave/components.mjs'
const {transferFor}=module
const file=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const catalog=JSON.parse(file('./catalog.json'))
const evidence=JSON.parse(file('./evidence.json'))
const cards=new Map(catalog.cards.map(row=>[row.id,row]))
const patterns=['sweep','switch','pulse']
const keys=['action','id','limit','sources','test','title']
const ids=config=>transferFor(config).map(r=>r.id)
const allowed=(row,engine,pattern)=>(row.engines[0]==='*'||row.engines.includes(engine))&&
  (!row.pattern||row.pattern===pattern)
function check(config) {
  const results=transferFor(config)
  assert.ok(results.length>0 && results.length<=3)
  assert.equal(results.length,new Set(results.map(r=>r.id)).size)
  for(const c of results){
    const row=cards.get(c.id)
    assert.ok(row && allowed(row,config.engine,config.pattern),c.id)
    assert.deepEqual(Object.keys(c).sort(),keys)
    for(const k of ['title','action','test','limit'])assert.equal(c[k],row[k])
    assert.ok(c.sources.length>=1 && c.sources.length<=3)
    const primary=row.refs.map(id=>evidence.proofs[id])
    const extra=primary.find(p=>p.post)?.post
    assert.deepEqual(c.sources,[...new Set(primary.map(p=>p.url)),...(extra?[extra]:[])])
    assert.match(c.sources[0],/^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[0-9a-f]{40}\/.+#L\d+/)
    for(const u of c.sources){
      const url=new URL(u)
      assert.ok(['github.com','x.com'].includes(url.hostname))
      assert.equal(url.protocol,'https:')
      assert.equal(url.search+url.password+url.username,'')
    }
  }
  return results.map(c=>c.id)
}
test('独立模块只导出 transferFor，无运行时读取、网页副作用或代码解释',()=>{
  assert.deepEqual(Object.keys(module),['transferFor'])
  assert.doesNotMatch(file('index.mjs'),/\b(import|eval|fetch|WebSocket|XMLHttpRequest|document|localStorage|navigator|setInterval|setTimeout|window|Function)\s*[.({*]/)
  assert.doesNotMatch(file('index.mjs'),/<\/script|Math\.random|Date\.now|performance\.now/i)
})
test('直接与当前工作台的全部入口比对，无引擎、路线遗漏',()=>{
  const names=catalog.cards.filter(c=>!c.pattern&&!c.id.startsWith('tr-shared-')).flatMap(c=>c.engines)
  assert.deepEqual(names.sort(),[...available].sort())
  assert.equal(available.length,21)
  for(const engine of available){
    assert.deepEqual(Object.keys(games[engine].variants).sort(),[...patterns].sort())
    assert.equal(check({engine})[0],'tr-'+engine)
    const seen=new Set()
    for(const pattern of patterns) {
      const r=check({engine,pattern})
      assert.equal(r[0],'tr-'+engine+'-'+pattern)
      assert.equal(r[1],'tr-'+engine)
      assert.equal(r.length,3)
      seen.add(r[0])
    }
    assert.equal(seen.size,3)
  }
})
test('覆盖世界、手感、难度及目标的 6804 个组合，输入冻结时也可重放',()=>{
  let n=0
  for(const engine of available)for(const pattern of patterns)
    for(const world of ['alpine','dusk','ink','neon'])for(const feel of ['snap','weight','flow'])
    for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7]){
      const c=Object.freeze({engine,pattern,world,feel,difficulty,target,seed:1+(n*137)%9999})
      const first=ids(c)
      assert.equal(first[0],'tr-'+engine+'-'+pattern)
      assert.equal(first.length,3)
      assert.deepEqual(first,ids({...c,seed:9999,cues:['private-demo-value']}))
      n++
    }
  assert.equal(n,6804)
})
test('全部 18 主题与 63 个路线交叉，问题只召回可用卡，专属卡始终在场',()=>{
  let n=0
  for(const engine of available)for(const pattern of patterns)
    for(const [tag,words] of Object.entries(catalog.aliases)){
      const r=check({engine,pattern,designNeeds:tag})
      assert.ok(r.includes('tr-'+engine+'-'+pattern))
      if(catalog.cards.some(c=>allowed(c,engine,pattern)&&c.tags.includes(tag))){
        assert.ok(cards.get(r[0]).tags.includes(tag))
      }
      assert.deepEqual(r,ids({engine,pattern,needs:words.at(-1)}))
      n++
    }
  assert.equal(n,1134)
})
test('每一张跨玩法卡都能按具体问题独立命中，不会匹配到无关引擎',()=>{
  const reached=new Set()
  for(const row of cards.values()){
    if(!row.issues.length){
      const c={engine:row.engines[0],pattern:row.pattern??undefined}
      reached.add(check(c)[0])
      continue
    }
    const domains=available.filter(e=>allowed(row,e,'sweep'))
    assert.ok(domains.length>=2)
    for(const e of available){
      for(const pattern of patterns){
        const config={engine:e,pattern,problemTags:[row.issues[0]]}
        const got=ids(config)
        if(!allowed(row,e,pattern)){assert.ok(!got.includes(row.id));continue}
        assert.equal(got[0],row.id)
        reached.add(got[0])
      }
    }
    for(const word of row.issues){
      assert.equal(check({engine:domains[0],pattern:'switch',issue:word})[0],row.id)
    }
  }
  assert.equal(reached.size,catalog.cards.length)
})
test('交接语义，标签优先级、路线保留和选择范围',()=>{
  const c={engine:'drive',pattern:'sweep'}
  assert.equal(ids({...c,need:'手感'})[0],'tr-drive-sweep')
  assert.equal(ids({...c,issue:'摇杆死区'})[0],'tr-shared-aiming')
  const combined=ids({...c,issues:['双指卡键'],needs:'帧率',tags:'抖动'})
  assert.deepEqual(combined,['tr-shared-touch','tr-shared-clock','tr-drive-sweep'])
  assert.equal(ids({engine:'aim',pattern:'switch',issue:'遮挡'})[0],'tr-aim-switch')
  assert.equal(ids({engine:'stealth',pattern:'sweep',issue:'遮挡'})[0],'tr-stealth-sweep')
  assert.equal(ids({engine:'stealth',pattern:'switch',issue:'遮挡'})[0],'tr-shared-visibility')
  assert.equal(ids({engine:'traverse',pattern:'switch',issue:'遮挡'})[0],'tr-traverse')
  assert.equal(ids({engine:'logic',pattern:'pulse',problem:'无解'})[0],'tr-shared-solve')
  assert.equal(ids({engine:'pulse',pattern:'sweep',design:'音频'})[0],'tr-pulse')
  assert.equal(ids({engine:'jump',pattern:'switch',issue:'预按'})[0],'tr-shared-tapping')
  assert.ok(!ids({engine:'drive',pattern:'pulse',issue:'拆单'}).includes('tr-shared-money'))
  assert.deepEqual(ids({...c,tags:'FEEDBACK、timing'}),ids({...c,tags:['反馈','节奏']}))
  assert.deepEqual(ids({...c,issue:'不在词表里的整段说明'}),ids(c))
})
test('不接受无效引擎和未知路线，缺字段时不擅自指定玩法',()=>{
  for(const c of [null,undefined,{},'',1,[],{engine:'harvest'},{engine:'constructor'},
    {engine:'__proto__'},Object.create({engine:'pulse'}),{engine:'jump',pattern:null},
    {engine:'jump',pattern:'else'},{engine:'jump',pattern:['sweep']}])assert.deepEqual(transferFor(c),[])
  assert.ok(ids({engine:'pulse'}).every(id=>!cards.get(id).pattern))
})
test('不回显文本、凭据、输入 URL、回放标识或内部权重，返回值按次分离',()=>{
  const guarded={engine:'jump',pattern:'sweep',tags:['私有标记','https://invalid.example/秘密',5],ids:['私有标记'],
    goal:'x'.repeat(2000),get issue(){throw Error('不能读取访问器')},get player(){throw Error('不能读取身份')}}
  const r=transferFor(guarded)
  assert.doesNotMatch(JSON.stringify(r),/私有标记|秘密|invalid\.example/)
  const original=structuredClone(r)
  r[0].sources.push('private');r[0].title='改动';r.reverse()
  assert.deepEqual(transferFor(guarded),original)
  assert.deepEqual(ids(guarded),ids({engine:'jump',pattern:'sweep'}))
})
test('跨仓去重，每个推荐可回到固定来源、许可、素材例外和原值',()=>{
  assert.equal(new Set(Object.keys(evidence.projects).map(s=>s.toLowerCase())).size,evidence.stats.selectedRepos)
  assert.equal(Object.keys(evidence.proofs).length,evidence.stats.rules)
  assert.equal(evidence.stats.newRepos,catalog.newEvidence.length)
  assert.equal(cards.size,evidence.stats.cards)
  for(const r of cards.values()){
    assert.ok(r.refs.length)
    assert.match(r.action,/\d/)
    for(const id of r.refs){
      const p=evidence.proofs[id], project=evidence.projects[p.source]
      assert.ok(p.observed && project.assets && project.code)
      assert.ok(p.url.includes('/blob/'+project.version+'/'))
      assert.ok(project.licenseURL.includes('/blob/'+project.version+'/'))
      assert.match(project.licenseSHA256,/^[0-9a-f]{64}$/)
      if(p.post)assert.equal(evidence.posts[p.source].url,p.post)
    }
  }
})

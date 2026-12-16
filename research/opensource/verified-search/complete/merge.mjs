import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createSearch as parentSearch} from '../combined/search.mjs'
import {createIndex} from '../api.mjs'
export const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
export const sha=s=>createHash('sha256').update(s).digest('hex')
const hashes={
  '../combined/catalog.json':'7126aa1ce86265b677096541903f46850c9478c1ae7387a3274f7f3d20e2a813',
  '../../coop-cooking/records.json':'e030e04ff83f2bb1d1b0878a1f88b40e97d91797efe0f6add195c49979c93b5f',
  '../../coop-cooking/verified.json':'161c9e025f141a33370dde113519180d833410b5bbabccc58205c76a36dd9141',
  '../../coop-cooking/online.json':'0fb485061ab05b9df6b4db8a4360383ffe5ecacd158c9ab51ccc704669ee583f',
  '../../coop-cooking/experiments.json':'3734bed97cc5744c2e64d4db2a62c3cdce3a7976556c8cc81c5110ab677f22b3'
}
const uniq=a=>[...new Set(a)]
const tagRules={
  turn:['换班时重置余量','turn','多人协作','logic','本地轮流','换手','行动时间'],
  invite:['先邀请，接手后再显示','turn','多人协作','logic','同屏','邀请','接手'],
  commit:['只结算已提交的收益','turn','多人协作','logic','入账','本地轮流','结算'],
  bag:['选料前先检查剩余空间','order','采收经营','pointer','原材料','占位','退料'],
  mix:['一份材料只抵一项需求','order','采收经营','logic','配方','材料状态','合成'],
  explain:['把缺料和做错分开反馈','order','采收经营','logic','订单','提示','评分'],
  ready:['分开装盘与交单','order','采收经营','pointer','取餐','订单','交单'],
  pace:['在每个步骤结束时反馈','order','采收经营','logic','余量','反馈','计时'],
  queue:['分开设定开单和截单','order','采收经营','logic','订单','期限','调度'],
  teach:['动作成功再推进教程','','创作工具','logic','新手','教学','反例']
}
const identity=e=>e.repo.toLowerCase()
export const key=e=>JSON.stringify([identity(e),e.commit,e.observation.normalize('NFKC').replace(/\s+/gu,'')])
function join(rows){
  const out=new Map()
  for(const e of rows){
    const prior=out.get(key(e))
    if(!prior){out.set(key(e),{...e,also:[]});continue}
    for(const field of ['status','license','licenseUrl','licenseStatus','observation'])assert.equal(prior[field],e[field],'同观察的证据冲突 '+e.id)
    prior.also.push(e)
    prior.refs=uniq([...prior.refs,...e.refs])
    prior.tags=uniq([...prior.tags,...e.tags])
    prior.tracks=uniq([...prior.tracks,...e.tracks])
    assert.deepEqual(prior.devices,e.devices)
    if(prior.engine==='未标明')prior.engine=e.engine
    if(prior.role==='用途未标明')prior.role=e.role
  }
  return [...out.values()]
}
function summary(rows){
  const db=createIndex({version:1,entries:rows})
  const count=(k,v)=>db.search({[k]:v,limit:0}).summary
  return {...db.summary,fixedEntries:count('status','fixed').entries,leadEntries:count('status','lead').entries,
    license:{linked:count('licenseStatus','proof').repos,review:count('licenseStatus','review').repos,pending:count('licenseStatus','pending').repos}}
}
function validate(e){
  assert.match(e.commit,/^[a-f0-9]{40}$/)
  const prefix='https://github.com/'+identity(e)
  const blob=prefix+'/blob/'+e.commit+'/'
  assert.ok(e.refs.includes(e.source)&&new Set(e.refs).size===e.refs.length)
  for(const ref of e.refs){
    if(e.status==='lead'&&ref.toLowerCase()===prefix+'/tree/'+e.commit)continue
    assert.ok(ref.toLowerCase().startsWith(blob))
    const m=ref.match(/#L([1-9]\d*)(?:-L([1-9]\d*))?$/)
    assert.ok(m&&Number(m[1])<=Number(m[2]||m[1]))
  }
  if(e.status==='fixed')assert.match(e.digest,/^[a-f0-9]{64}$/)
  if(e.licenseStatus==='pending')assert.equal(e.licenseUrl,null)
  else assert.ok(e.licenseUrl.toLowerCase().startsWith(blob))
}
export function compose(){
  const [base,patch,proof,online,results]=Object.entries(hashes).map(([name,digest])=>{
    const s=read(name)
    assert.equal(sha(s),digest,'资料快照与原核验版本不同 '+name)
    return JSON.parse(s)
  })
  const staged=parentSearch(patch)
  assert.deepEqual([staged.summary.repos,staged.summary.external],[465,8])
  const existing=new Set(base.entries.map(identity))
  const files=new Map(proof.map(f=>[JSON.stringify([f.repo,f.commit,f.path]),f]))
  assert.equal(proof.length,26);assert.equal(files.size,proof.length)
  assert.equal(online.passed,proof.length);assert.deepEqual(online.issues,{})
  const consumed=[]
  function match(r,f,kind){
    const k=JSON.stringify([r.repo,r.commit,f.path])
    const upstream=files.get(k)
    assert.ok(upstream,'清单漏项或重复 '+f.path)
    assert.equal(upstream.kind,kind)
    for(const [a,b] of [['sha256','sha256'],['blob','blob'],['lines','lines'],['bytes','length']])assert.equal(f[a],upstream[b])
    assert.equal(f.http,200)
    assert.equal(f.url,'https://github.com/'+r.repo+'/blob/'+r.commit+'/'+f.path)
    assert.match(f.blob,/^[a-f0-9]{40}$/)
    assert.match(f.sha256,/^[a-f0-9]{64}$/)
    assert.ok(f.links.length)
    for(const link of f.links){
      assert.ok(link.startsWith(f.url+'#L'))
      const [lo,hi]=link.substring(f.url.length+2).split('-L').map(Number)
      assert.ok(lo>0&&lo<=(hi||lo)&&(hi||lo)<=upstream.lines)
    }
    files.delete(k);consumed.push(kind)
  }
  const batch=[]
  for(const r of patch.records){
    assert.ok(!existing.has(identity(r)));existing.add(identity(r))
    match(r,r.licenseProof,'license')
    for(const lesson of r.lessons){
      const [title,track,topic,mode,...tags]=tagRules[lesson.id]
      assert.equal(lesson.url,lesson.files[0].links[0])
      for(const f of lesson.files)match(r,f,f.path.endsWith('.md')?'doc':'source')
      batch.push({id:'coop-cooking/'+lesson.id,repo:r.repo,commit:r.commit,engine:r.engine,status:'fixed',
        role:/原型|示例/.test(r.kind)?'示例与原型':r.kind.includes('游戏')?'游戏记录':'用途未标明',kind:r.kind,topic,tags:['双人协作与烹饪',...tags],
        tracks:track?[track]:[],devices:[mode],title,principle:lesson.principle,observation:lesson.parameter,parameter:lesson.experiment,
        risk:lesson.risk,check:lesson.experiment,symbol:'',source:lesson.url,refs:lesson.files.flatMap(f=>f.links),digest:lesson.files[0].sha256,
        license:r.license,licenseUrl:r.licenseProof.url,licenseStatus:'proof',scope:r.licenseScope,licenseDigest:r.licenseProof.sha256,
        evidenceFiles:lesson.files.map(f=>({path:f.path,sha256:f.sha256,url:f.url,lines:f.lines,type:f.path.endsWith('.md')?'说明':'实现'}))})
    }
  }
  assert.equal(files.size,0)
  const raw=[...base.entries,...batch]
  raw.forEach(validate)
  const entries=join(raw)
  entries.forEach(validate)
  const aliases=Object.fromEntries(entries.flatMap(e=>e.also.map(x=>[x.id,e.id])))
  const role=Array.from(Map.groupBy(entries,identity).values(),group=>{
    const tags=uniq(group.map(e=>e.role))
    return tags.length===1?tags[0]:'多批用途不同'
  })
  const catalog={version:1,entries}
  const totals={input:summary(base.entries),new:summary(batch),combined:summary(raw),unique:summary(entries),
    repositoryRoles:Object.fromEntries([...Map.groupBy(role,x=>x)].map(([k,v])=>[k,v.length])),
    rolledUp:Object.keys(aliases).length,aliases,sourceOnly:uniq(entries.filter(e=>e.status==='fixed').map(e=>e.source)).length,
    distinctAnchors:uniq(entries.flatMap(e=>e.refs)).length,
    checked:Object.fromEntries([...Map.groupBy(consumed,x=>x)].map(([k,v])=>[k,v.length])),hashes}
  const grid=results.grid.map(({config,scan,unmerged})=>{
    assert.equal(scan.wins,unmerged.wins);assert.equal(scan.losses,unmerged.losses)
    return {...config,early:unmerged.counts['pair > sliced']||0,late:unmerged.counts['sliced > fresh']||0,wins:scan.wins}
  })
  return {catalog,totals,grid}
}

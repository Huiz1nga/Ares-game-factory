import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createSearch} from '../verified-search/combined/search.mjs'
const path=n=>new URL(n,import.meta.url)
const read=n=>readFileSync(path(n),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
const json=n=>JSON.parse(read(n))
const check=process.argv.includes('--check')
function emit(name,value){
  const s=typeof value==='string'?value:JSON.stringify(value,null,2)+'\n'
  if(check)assert.ok(read(name)===s,'需要复核 '+name)
  else writeFileSync(path(name),s)
}
const base=json('../verified-search/combined/catalog.json')
const patch=json('records.json'),online=json('online.json')
const known=new Set(base.entries.map(e=>e.repo.toLowerCase()))
assert.equal(known.size,457)
const before=known.size
for(const src of ['records.json','growth/records.json','engine-notes/notes.json','scale/records.json','regimes/records.json','transfer/catalog.json','authoring/mechanisms.json','playbook/records.json','loops/records.json','horizons/records.json','modulators/records.json','constraints/records.json','prototypes/records.json','routes/records.json','choice-systems/records.json','atlas/ab/records.json','control-portability/records.json']){
  const input=json('../'+src)
  for(const item of (Array.isArray(input)?input:input.candidates||input.evidence||input.newEvidence||[]))
    for(const alias of item.aliases||[])known.add(alias.toLowerCase())
}
const names=new Set(patch.records.map(r=>r.repo.toLowerCase()))
assert.equal(names.size,patch.records.length)
for(const name of names)assert.ok(!known.has(name),name+' 已收录')
const merged=createSearch(patch)
const all=merged.search({status:'external',limit:500}).items
const sources=['# 固定来源与作用边界','','静读公开文本。每条的原观察、迁移实验和限制分开记录。仓库根 MIT 不推定素材、引擎、服务、依赖和第三方内容的授权。所有按钮文案、算例及图形均独立编写。','']
let files=[]
for(const r of patch.records){
  const {repo,commit,engine,kind,licenseProof,licenseScope,lessons}=r
  sources.push('## '+repo,'',engine+' · '+kind+' · [固定提交 '+commit.slice(0,12)+'](https://github.com/'+repo+'/tree/'+commit+') · [MIT 根许可]('+licenseProof.url+')','',licenseScope,'')
  for(const lesson of lessons){
    sources.push('### '+lesson.principle,'','**源码观察**　'+lesson.parameter,'','**本地对照**　'+lesson.experiment,'','**边界**　'+lesson.risk,'')
    for(const f of lesson.files)sources.push('- '+f.path+'　'+f.links.map(u=>'['+u.split('#')[1]+']('+u+')').join(' · '))
    sources.push('')
  }
  for(const f of [licenseProof,...lessons.flatMap(l=>l.files)]){
    const proof={repo,commit,path:f.path,kind:f.path==='LICENSE'?'license':f.path.endsWith('.md')?'doc':'source',sha256:f.sha256,blob:f.blob,length:f.bytes,lines:f.lines}
    assert.ok(f.http===200&&/^[a-f0-9]{64}$/.test(f.sha256))
    files.push(proof)
  }
}
assert.equal(new Set(files.map(f=>f.repo+'/'+f.path)).size,files.length)
assert.equal(online.passed,files.length)
assert.equal(Object.keys(online.issues).length,0)
const summary={before,otherAliases:known.size-before,newRepos:names.size,union:merged.summary.repos,lessons:all.flatMap(g=>g.entries).length,
  engines:Object.fromEntries(['Web','Godot','Unity'].map(k=>[k,patch.records.filter(r=>r.engine===k).length])),
  files:files.length,kinds:Object.fromEntries(['license','doc','source'].map(k=>[k,files.filter(f=>f.kind===k).length])),
  extensionStatus:merged.summary.external,priorFixedUnchanged:merged.summary.fixed,recordDigest:createHash('sha256').update(read('records.json')).digest('hex')}
assert.equal(summary.union,before+names.size);assert.equal(summary.lessons,online.lessons)
emit('SOURCES.md',sources.join('\n'))
emit('verified.json',files)
emit('inventory.json',summary)
const js=s=>read(s).replace(/^import .+\n/gm,'').replace(/^export /gm,'')
const html=read('lab.in').replace('/*MODEL*/',()=>js('model.mjs')).replace('/*SURVEY*/',()=>js('survey.mjs'))
assert.doesNotMatch(html,/fetch\(|XMLHttpRequest|<script [^>]*src=|\bimport\s*\{/)
emit('lab.html',html)
console.log(summary)

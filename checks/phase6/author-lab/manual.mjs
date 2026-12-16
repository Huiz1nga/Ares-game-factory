import {corpus,frozen} from './lock.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const tag=process.argv[2]||'second'
assert.match(tag,/^[a-z0-9-]+$/)
const file=f=>new URL(f,import.meta.url)
const read=f=>JSON.parse(readFileSync(file(f)))
const run=read('run-'+tag+'.json')
assert.deepEqual(run.frozen,frozen)
for(const [path,digest] of Object.entries(run.modules)){
  assert.ok(/^(?:library|production|studio|fusion)\//.test(path)&&!/audit|bench|\.vault|\.private|\.scratch|\/checks\//i.test(path))
  assert.equal(createHash('sha256').update(readFileSync(file('../../../'+path))).digest('hex'),digest,'版本已变动，请分批 '+path)
}
const {readWish}=await import('../../../studio/forge/request.mjs')
const {plan,defaults}=await import('../../../studio/forge/all.mjs')
const {makeDemo}=await import('../../../studio/forge/lens/index.mjs')
const {decorate}=await import('../../../studio/forge/finish.mjs')
const {wrapGoal}=await import('../../../production/goals/index.mjs')
const missing=new Set(corpus.slice(0,25).map(x=>x.want.split('.')[0]))
for(const q of run.rows)missing.delete((q.clicked||q.focus||q.direct).config?.engine)
const rows=[],additional={}
for(const row of run.rows.filter(x=>x.type==='具体')){
  const x=readWish(row.text)
  const found=x.shelf?.find(v=>v.code===row.want||v.engine===row.want)
  const record={n:row.n,menu:x.shelf?.length||0,code:found?.code||null,already:row.direct.check==='配置对位'||row.clicked?.check==='配置对位'}
  rows.push(record)
  if(!found)continue
  const y=readWish(row.text,{design:found.code}),d=y.match
  if(!d){record.error=y.problem;continue}
  const p=plan(d.ids,{...defaults,difficulty:d.difficulty??defaults.difficulty,picks:d.picks})
  const c=p.config
  if(!c){record.error=p.summary;continue}
  assert.equal(c.engine+'.'+c.pattern,found.code)
  const w=row.condition
  record.role=w.startsWith('画')?w.slice(1)===c.world:w.startsWith('感')?w.slice(1)===c.feel:true
  record.config=c
  record.absentEngine=missing.has(c.engine)
  const path='production/forge/'+c.engine+'/index.mjs'
  if(!run.modules[path])additional[path]=createHash('sha256').update(readFileSync(file('../../../'+path))).digest('hex')
  const create=decorate(wrapGoal((await import('../../../production/forge/'+c.engine+'/index.mjs')).createScene))
  const demo=makeDemo(c)
  const live=create(c),staticScene=create(c)
  let example
  for(let t=0;t<demo.frames;t++){
    live.step(1/60,demo.keys(t));staticScene.step(1/60,{})
    const a=demo.metric(staticScene.snapshot()),b=demo.metric(live.snapshot())
    if(a!==b)example=[t+1,a,b]
  }
  record.example=example
}
const stage=rows.filter(x=>!x.already)
const summary={missing:[...missing],N:rows.length,remaining:stage.length,
  shelf:stage.filter(x=>x.menu).length,available:stage.filter(x=>x.code).length,
  sameRoles:stage.filter(x=>x.role&&x.example).length,
  unavailable:stage.filter(x=>!x.config).map(x=>x.n),roleLost:stage.filter(x=>x.role===false).map(x=>x.n)}
const output={versionId:run.versionId,summary,additional,rows}
const name='manual-'+tag+'.json'
if(process.argv.includes('--new'))writeFileSync(file(name),JSON.stringify(output,null,2)+'\n',{flag:'wx'})
else assert.ok(JSON.stringify(read(name))===JSON.stringify(output))
console.log(summary,rows.find(x=>x.absentEngine))


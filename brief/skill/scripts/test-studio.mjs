import {sentence} from './dispatch.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import {prepare,inspectJob,latestTake,repeated} from './studio.mjs'
import {runCodex} from './codex-run.mjs'
import {reviewTemplate} from './review-board.mjs'
import {read,write} from './content.mjs'

const brief={target:'web',title:'不应进入需求的私有标题',private:true,request:'想让信使在雨中跑到山顶。',values:{},
 plan:{schema:'zc-brief/1',action:'赶在落日前收齐图章',style:'水彩',genre:'平台跳跃',difficulty:'轻松',delivery:'share',source:'待制作',
   changes:['掉落从最近一站继续'],gaps:[],checks:['内部检查'],defaults:[]}}
function fresh(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zc-studio-'))
 const job=path.join(dir,'job')
 const receipt=prepare(job,brief)
 return {job,receipt,info:inspectJob(job,receipt.skill),clear:()=>fs.rmSync(dir,{recursive:true,force:true})}
}
test('private card creates a pinned author folder with the skill alone and one request',()=>{
 const {job,receipt,info,clear}=fresh()
 try{
  assert.deepEqual(fs.readdirSync(info.author),['skill'])
  assert.equal(info.intake.protocol,3)
  assert.deepEqual(read(path.join(job,'brief.private.json')),brief)
  assert.match(info.intake.request,/雨中.*图章.*水彩.*轻松.*掉落/)
  assert(!info.intake.request.includes(brief.title))
  assert(!JSON.stringify(receipt).includes(brief.request))
  assert.throws(()=>prepare(job,brief))
  assert.throws(()=>inspectJob(job,'f'.repeat(64)))
  fs.appendFileSync(path.join(info.author,'skill/SKILL.md'),'oops')
  assert.throws(()=>inspectJob(job,receipt.skill))
 }finally{clear()}
})
test('latest failed take cannot fall back to a stale pass, repeated evidence is not a new run',()=>{
 const {info,clear}=fresh()
 try{
  for(const n of [1,2])fs.mkdirSync(path.join(info.author,'take-0'+n))
  write(path.join(info.author,'take-01','suite.json'),{})
  assert.throws(()=>latestTake(info.author))
  write(path.join(info.author,'take-02','suite.json'),{})
  assert.equal(latestTake(info.author),'take-02')
  const run=t=>({slug:'one',recipe:'a',variants:'b',suiteKey:t,results:[0,1].map(i=>({id:'case-'+i,
    sha256:String(i),patch:{t:i},modes:{desktop:{log:t+'d'},phone:{log:t+'p'}}}))})
  repeated(run('first'),run('second'))
  assert.throws(()=>repeated(run('one'),run('one')))
  const bad=run('second')
  bad.results[1].modes.phone.log='firstp'
  assert.throws(()=>repeated(run('first'),bad))
  const plan={slug:'one',reject:['失败条件'],desktop:{proof:{win:4}},phone:{proof:{win:5}}}
  const f=reviewTemplate(plan,run('first'))
  assert(f.decision==='pending'&&f.blockers.length===1&&!f.reviewer&&!f.checks[0].clear&&!f.desktop.witness)
 }finally{clear()}
})
test('dry run has no auth or process, then a test double checks one isolated invocation and prevents rebilling',async()=>{
 const {job,info,clear}=fresh()
 try{
   const dry=await runCodex(info,false,{env:{}})
   assert.equal(dry.configured,false)
   assert.equal(dry.paidRequest,false)
   assert(!fs.existsSync(path.join(job,'operator-codex-home')))
   await assert.rejects(runCodex(info,true,{env:{}}),/dedicated executable/)
   let called=0
   const fake={ZC_STUDIO_CODEX_EXE:process.execPath,ZC_STUDIO_CODEX_API_KEY:'test-sentinel',ZC_STUDIO_DEDICATED_WORKER:'1',OPENAI_API_KEY:'ambient',ZC_STUDIO_CODEX_MODEL:'test-only'}
   const session=async({args,options},prompt)=>{
    called++
    assert.equal(options.shell,false)
    assert.equal(options.cwd,info.author)
    assert.equal(options.env.CODEX_API_KEY,'test-sentinel')
    assert.equal(options.env.OPENAI_API_KEY,undefined)
    assert.equal(options.env.ZC_STUDIO_CODEX_API_KEY,undefined)
    assert(args.includes('--ephemeral')&&args.includes('workspace-write')&&args.includes('--ignore-user-config')&&!args.includes('resume'))
    assert(!args.join(' ').includes(brief.request))
    assert.equal(args.at(-1),'-')
    assert.equal(JSON.parse(prompt.trim().split('\n').at(-1)),info.intake.request)
   }
   const options={env:fake,session,install:()=>{}}
   await assert.rejects(runCodex(info,true,{...options,env:{...fake,ZC_STUDIO_DEDICATED_WORKER:'0'}}),/disposable/)
   const result=await runCodex(info,true,options)
   assert.equal(result.stage,'returned')
   await assert.rejects(runCodex(info,true,options),/already been attempted/)
   assert.equal(called,1)
   assert(!fs.readFileSync(path.join(job,'invocation.private.json'),'utf8').includes('test-sentinel'))
 }finally{clear()}
})

test('a web brief becomes one sentence without duplicate focus text',()=>{
 const request='做个推箱子。 挑战极限。'
 assert.equal(sentence({...brief,request,plan:{...brief.plan,action:request+' · 随时撤销一步',style:'由制作人建议',difficulty:'挑战极限',changes:[]}}),'做个推箱子，挑战极限，随时撤销一步。')
 assert.equal(sentence('想做一款平台游戏！'),'想做一款平台游戏！')
})

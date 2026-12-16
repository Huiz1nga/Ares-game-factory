// Package the production command with the local public runtime it actually loads.
// This is an internal developer kit. No prior submissions, service or hidden data.
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import {dirname,resolve,relative,sep} from 'node:path'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../../',import.meta.url)),paths=new Set()
const rel=path=>relative(root,path).split(sep).join('/')
const target=process.argv[2]
assert.ok(target&&/^[a-zA-Z0-9-]{1,38}$/.test(target),'Give the kit a new edition label.')
const dest=resolve(root,'.local','authoring-kits',target,'zaochang-author')
const keep=path=>{
  assert.match(path,/^(production|fusion|library|studio|research)\/[A-Za-z0-9_./-]+$/)
  assert.ok(!/(?:^|\/)(?:\.|private|sealed|audit|advisor|archive|personal|node_modules|services|secrets|vault|credentials)/i.test(path),path)
  assert.ok(/\.(mjs|css|json|md)$/.test(path),path);paths.add(path)
}
const hooks=registerHooks({load(url,context,next){
  if(url.startsWith('file:'))keep(rel(fileURLToPath(url)))
  else assert.ok(url.startsWith('node:'))
  return next(url,context)
}})
const {inspectIdea}=await import('../../production/authoring/plan.mjs')
const {deliver}=await import('../../production/authoring/deliver.mjs')
const {available,presets}=await import('../../studio/forge/all.mjs')
for(const engine of available){
  assert.ok(presets[engine],engine)
  const input={version:1,references:presets[engine]}
  const {report}=inspectIdea(input)
  assert.equal(report.config.engine,engine)
  await deliver(input,{review:report.review})
}
for(const action of ['relay.sweep','relay.switch','relay.pulse','roster.sweep','promise.sweep']){
  const input={version:1,references:presets.quest,manual:{action}}
  const {report}=inspectIdea(input)
  assert.equal(report.config?.engine+'.'+report.config?.pattern,action)
  const {receipt}=await deliver(input,{review:report.review})
  assert.equal(receipt.rows[0].quality,'author')
  assert.equal(receipt.proof.status,'observed')
  assert.equal(receipt.feedback.engine,report.config.engine)
}
hooks.deregister()
for(const f of ['studio/forge/player.css','production/authoring/cli.mjs','production/authoring/SKILL.md','production/authoring/authoring.test.mjs'])keep(f)
for(const eg of ['snow','question','lock','three','ask','partial','priority','roster','promise'])keep('production/authoring/examples/'+eg+'.json')
const sha=x=>createHash('sha256').update(x).digest('hex')
const out=[]
let size=0
for(const f of [...paths].sort()){
  const bytes=await readFile(resolve(root,f))
  assert.ok(!/(C:[/\\]Users[/\\]|sk-proj-[a-zA-Z0-9_]{14}|BEGIN [A-Z ]*PRIVATE KEY)/i.test(bytes.toString('utf8')),f)
  out.push({f,bytes});size+=bytes.length
}
await mkdir(dirname(dest),{recursive:true})
await mkdir(dest)
out.push({f:'START.md',bytes:Buffer.from(['# 造场 · 本地网页制作工具','',
'内部研发交接。请先完整解压。需要 Node.js 24，不需要安装其他包，也不会发起付费调用。','',
'在本目录打开命令行，先看会前演示的原始需求。','',
'`node production/authoring/cli.mjs inspect production/authoring/examples/question.json`','',
'该例需要确认动作。已明确选中本例动作的输入是 examples/snow.json。后续命令与输入格式见 [操作说明](production/authoring/SKILL.md)。','',
'新增 examples/roster.json 可离线复核轮换排阵。从第一个双选轮开始，先派下一轮不需要的人。另有 examples/promise.json，第一封留油点灯，下一封可送油请船。五个手选动作只在作者选择后启用。','',
'运行 `node --test production/authoring/authoring.test.mjs` 可验证本包的导出、恢复、操作差异和例外。','',
'只含生成网页所需程序，不含平台网站、浏览器复核工具、真实用户数据或密钥。分享给玩家时只使用生成的 play.html 或 remix.html。',''].join('\n'))})
const fingerprints={}
for(const {f,bytes} of out){
  const file=resolve(dest,f)
  await mkdir(dirname(file),{recursive:true})
  await writeFile(file,bytes,{flag:'wx'})
  assert.equal(sha(bytes),sha(await readFile(file)))
  fingerprints[f]=sha(bytes)
}
await writeFile(resolve(dest,'SHA256SUMS.txt'),Object.entries(fingerprints).map(([file,hash])=>hash+'  '+file).join('\n')+'\n',{flag:'wx'})
console.log(JSON.stringify({files:out.length+1,size,manifest:sha(JSON.stringify(fingerprints)),dest}))

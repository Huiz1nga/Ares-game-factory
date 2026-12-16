// One attempt per run. Failed attempts never replace a verified handoff.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile, mkdtemp } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { zipSync,unzipSync } from 'fflate'
import { root, sha, getSchema, schemaBlob, git, verify } from './verify.mjs'
import { catalog,check } from './catalog.mjs'
import { buildKit } from './build.mjs'
import { probe } from './probe.mjs'
import { createProposal } from './pin.mjs'
import { crossCheck } from './runtime-proof.mjs'

const options=process.argv.slice(2)
check(options.length<=1 && options.every(x=>['--candidate','--submit','--check','--cloud'].includes(x)),'未知的交接模式')
const sourceSha=git(root,'rev-parse','HEAD').toString().trim()
const clean=()=>!git(root,'status','--porcelain').length&&git(root,'rev-parse','HEAD').toString().trim()===sourceSha
const checkOnly=options.includes('--check')
const submit=options.includes('--submit')
const cloud=options.includes('--cloud')
const candidate=options.includes('--candidate')||(cloud&&process.env.GITHUB_REF!=='refs/heads/main')
if(!checkOnly)check(clean(),'交付需要干净的已提交版本，开发自测可用 npm run parabox:check')
const base=join(root,'.local/parabox')
await mkdir(base,{recursive:true})
const dir=await mkdtemp(join(base,sourceSha.slice(0,12)+'-'))
const kit=join(dir,'kit')
const receipts=join(dir,'evidence')
const output=(path,obj)=>writeFile(path,JSON.stringify(obj,null,2)+'\n',{flag:'wx'})
const node=(cwd,...args)=>execFileSync(process.execPath,args,{cwd,stdio:'inherit',timeout:360000,windowsHide:true})
console.log('交付目录',relative(root,dir))
async function run(){
  const {revision,validate}=await getSchema()
  console.log('已核对清单规范',revision,schemaBlob)
  for(const name of ['09-alpine-world','10-echo-crash','11-golden-field']){
    const cwd=join(root,'games/flagships',name)
    check(process.env.npm_execpath,'请通过 npm run 执行')
    node(cwd,process.env.npm_execpath,'ci','--no-audit','--no-fund','--prefer-offline')
    node(cwd,process.env.npm_execpath,'test')
  }
  node(root,'--test','integration/parabox/*.test.mjs')
  const rows=await buildKit(kit,validate)
  for(const r of rows){
    const invalid=[{...r.manifest,hidden:true},{...r.manifest,capabilities:['save']},
      {...r.manifest,artifact:{...r.manifest.artifact,path:'../play.json.gz'}}]
    for(const bad of invalid)check(!validate(bad),'草案未拒绝非法输入')
    console.log('PASS',r.gameId,r.bytes,r.sha256)
  }
  const reference=cloud?await crossCheck(kit,rows):null
  const runtime=reference?null:await probe(kit,receipts)
  const final=await verify(kit,validate)
  check(JSON.stringify(rows)===JSON.stringify(final),'浏览器测试后包内容发生改变')
  const games=rows.map(({gameId,sha256})=>({gameId,sha256,passed:true}))
  if(!cloud)check(catalog.every(g=>g.modes.every(m=>runtime.modes.includes(g.id+'/'+m.id))),'模式覆盖不完整')
  const report={format:cloud?'ares-parabox-cross-check-v1':'ares-parabox-check-v1',
    sourceSha,clean:clean(),schemaBlob,paraboxSha:revision,passed:true,games,runtime,
    environment:{node:process.version,platform:process.platform},
    scope:cloud?'Build and input equivalence only. No cloud WebGL run.':'Ares local integration only',
    ...(reference?{renderedBaseline:reference}:{})}
  if(!checkOnly)check(report.clean,'验收期间提交或文件已变化')
  const reportPath=join(kit,'verification.json')
  await output(reportPath,report)
  const files={}
  for(const filename of ['index.html','host.html','README.md','catalog.json','verification.json',
    ...rows.flatMap(r=>['manifests/'+r.gameId+'.json',r.manifest.artifact.path])]){
    files[filename]=new Uint8Array(await readFile(join(kit,filename)))
  }
  const archive=zipSync(files,{level:6})
  const checked=unzipSync(archive)
  for(const [k,v] of Object.entries(files))check(sha(checked[k])===sha(v),'ZIP 复核失败 '+k)
  const name='ares-players-'+sourceSha.slice(0,12)+'.zip'
  await writeFile(join(dir,name),archive,{flag:'wx'})
  await writeFile(join(dir,name+'.sha256'),sha(archive)+'  '+name+'\n')
  console.log(cloud?'构建和实玩基线比对通过':'验收与打包通过',name,sha(archive))
  if(!checkOnly){
    const proposal=createProposal({out:join(dir,'proposal'),aresRoot:root,report:reportPath,
      target:candidate?sourceSha:undefined,submit})
    console.log('Parabox proposal',proposal.status,proposal.parent,proposal.old,proposal.target,proposal.submit,proposal.pullRequest||'')
  }
  await output(join(dir,'complete.json'),{sourceSha,archive:name,sha256:sha(archive),mode:options[0]||'prepare'})
}
try{await run()}catch(err){
  await output(join(dir,'failed.json'),{sourceSha,message:err.message.slice(0,500)})
  throw err
}

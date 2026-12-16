// Local operator adapter. No prompts in process arguments, no CLI login reuse, no billing retry.
// Use only on a dedicated, disposable worker with access restricted to this job.
import {spawn} from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {read,safeFile,hash} from './content.mjs'
const allowed=['SYSTEMROOT','SystemRoot','WINDIR','ComSpec','PATHEXT','PATH','Path','LOCALAPPDATA','APPDATA','ProgramFiles','ProgramFiles(x86)','USERPROFILE','HOME','LANG','TMP','TEMP','TMPDIR','PLAYWRIGHT_BROWSERS_PATH','GAME_CHROME']
const commandArgs=(model,effort)=>['exec','--ephemeral','--ignore-user-config','--skip-git-repo-check','--sandbox','workspace-write',
  '-c','shell_environment_policy.ignore_default_excludes=false','-c','shell_environment_policy.inherit="core"',
  '-c','web_search="live"','-c','project_doc_max_bytes=0','-c','shell_environment_policy.set.ZC_BROWSER_LOCK=".zc-browser.lock"',
  '-c','model_reasoning_effort="'+effort+'"','--model',model,'--color','never','--json','-']
export function cliSpec(root,author,env) {
 const model=env.ZC_STUDIO_CODEX_MODEL||'gpt-6.3-astra'
 const effort=env.ZC_STUDIO_CODEX_EFFORT||'ultra'
 assert(/^[a-z0-9][a-zA-Z0-9._:-]{0,99}$/.test(model)&&['low','medium','high','xhigh','max','ultra'].includes(effort),'invalid model/effort')
 const args=commandArgs(model,effort)
 const home=path.join(root,'operator-codex-home')
 const safe=Object.fromEntries(allowed.filter(k=>env[k]).map(k=>[k,env[k]]))
 const binary=env.ZC_STUDIO_CODEX_EXE
 const options={cwd:author,windowsHide:true,shell:false,stdio:['pipe','pipe','pipe'],env:{...safe,CODEX_HOME:home,CODEX_API_KEY:env.ZC_STUDIO_CODEX_API_KEY}}
 return {binary,args,options,home,model,effort}
}
function agentSession({binary,args,options},task,timeout){
 return new Promise((resolve,reject)=>{
   const child=spawn(binary,args,options)
   // Discard textual output, tool arguments and logs. Count terminal events only.
   let stream='',reached=false,failed=false
   const timer=setTimeout(()=>{failed=true;child.kill('SIGTERM')},timeout)
   child.on('error',()=>{clearTimeout(timer);reject(Error('runner could not start, inspect the dedicated worker'))})
   child.stdin.on('error',()=>{failed=true})
   child.stderr.resume()
   child.stdout.setEncoding('utf8')
   child.stdout.on('data',chunk=>{
    stream+=chunk
    const lines=stream.split('\n')
    stream=lines.pop()||''
    if(stream.length>8*1024*1024){stream='';failed=true;child.kill('SIGTERM')}
    for(const line of lines)try{
      const event=JSON.parse(line)
      if(event.type==='turn.completed')reached=true
      if(event.type==='turn.failed')failed=true
    }catch{/* ignore non-JSON status messages */}
   })
   child.once('close',code=>{
    clearTimeout(timer)
    if(code===0&&reached&&!failed)resolve()
    else reject(Error('runner ended without a complete turn. Check account, model, sandbox and network; do not automatically rebill.'))
   })
   child.stdin.end(task)
 })
}
function dependencies(root,author){
 const request=createRequire(path.join(author,'package.json'))
 try{request.resolve('playwright');return}catch{}
 const here=createRequire(import.meta.url)
 for(const name of ['playwright','playwright-core']){
  const src=path.dirname(here.resolve(name+'/package.json'))
  const dest=path.join(root,'node_modules',name)
  assert(!fs.existsSync(dest))
  fs.cpSync(src,dest,{recursive:true,force:false,errorOnExist:true})
 }
 request.resolve('playwright')
}
export async function runCodex({root,author,intake},execute=false,{env=process.env,session=agentSession,install=dependencies}={}){
 const record=read(safeFile(root,'studio.json'))
 assert(record.skill===intake.skill&&record.requestHash===hash(intake.request),'use a studio-prepared job')
 const spec=cliSpec(root,author,env)
 const {binary,model,effort,home}=spec
 const configured=Boolean(binary&&path.isAbsolute(binary)&&fs.existsSync(binary)&&fs.lstatSync(binary).isFile()&&
   (process.platform!=='win32'||/\.exe$/i.test(binary))&&env.ZC_STUDIO_CODEX_API_KEY?.trim())
 const ticket=path.join(root,'invocation.private.json')
 if(!execute)return {stage:'dry',model,effort,configured,alreadyAttempted:fs.existsSync(ticket),network:false,paidRequest:false}
 assert(configured,'Set a dedicated executable and API key on the private worker. No login will be reused.')
 assert(env.ZC_STUDIO_DEDICATED_WORKER==='1','use a restricted disposable worker, not a personal host')
 assert(!fs.existsSync(home)&&!fs.existsSync(ticket),'this job has already been attempted')
 assert.deepEqual(fs.readdirSync(author),['skill'],'fresh author workspace required')
 const prompt=fs.readFileSync(safeFile(root,'handoff.private.txt'),'utf8')
 assert.equal(prompt.trim().split('\n').at(-1),JSON.stringify(intake.request),'changed request')
 assert.equal(hash(prompt),record.promptHash,'modified instructions')
 install(root,author)
 fs.mkdirSync(home,{mode:0o700})
 const receipt={model,effort,requestHash:intake.requestHash,started:new Date().toISOString()}
 fs.writeFileSync(ticket,JSON.stringify(receipt)+'\n',{flag:'wx',mode:0o600})
 await session(spec,prompt,3600000)
 return {stage:'returned',model,effort}
}

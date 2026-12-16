import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'

export const base=path.dirname(fileURLToPath(import.meta.url))
export const input=path.resolve(base,'../../../output/交付/第19轮')
export const show=path.join(input,'造场-换你会怎么选.html')
export const studio=path.join(input,'造场-离线工作台.html')
export const kit=path.join(input,'造场-离线创作套件-第19轮.zip')
export const digest=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const require=createRequire(import.meta.url)
export function packagePath(){
  const standard=path.join(process.env.USERPROFILE||'','/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
  for(const guess of [process.env.PW,'playwright',standard,'playwright-core']){
    if(!guess)continue
    try{return require.resolve(guess)}catch{}
  }
  throw Error('请将 PW 设为本机已安装的 playwright 模块路径')
}
export async function session(dir){
  if(!/^[a-z0-9-]+$/.test(dir))throw Error('invalid evidence directory')
  const out=path.join(base,dir)
  fs.mkdirSync(out,{recursive:true})
  const temp=fs.mkdtempSync(path.join(out,'temp-'))
  const env0={TEMP:process.env.TEMP,TMP:process.env.TMP,TMPDIR:process.env.TMPDIR}
  for(const k of Object.keys(env0))process.env[k]=temp
  const packageEntry=packagePath(), {chromium}=require(packageEntry)
  const executablePath=[process.env.GAME_CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',chromium.executablePath()].find(x=>x&&fs.existsSync(x))
  const browser=await chromium.launch({headless:true,executablePath,downloadsPath:temp,args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']})
  const errors=[],blocked=[]
  const make=async (file,mobile=true)=>{
    const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:850},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,offline:true,acceptDownloads:true,locale:'zh-CN'})
    ctx.setDefaultTimeout(4700)
    await ctx.route(/^https?:/i,r=>{blocked.push(r.request().method());return r.abort()})
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message.slice(0,125))))
    const p=await ctx.newPage()
    await p.goto(pathToFileURL(file).href,{waitUntil:'domcontentloaded',timeout:18000})
    await p.waitForTimeout(840)
    return p
  }
  const close=async()=>{
    await browser.close()
    for(const [k,v] of Object.entries(env0))if(v==null)delete process.env[k];else process.env[k]=v
    if(path.dirname(fs.realpathSync(temp))===fs.realpathSync(out)&&path.basename(temp).startsWith('temp-'))fs.rmSync(temp,{recursive:true,force:true,maxRetries:3,retryDelay:250})
  }
  const shot=async(p,label)=>{await p.screenshot({type:'jpeg',quality:86,path:path.join(out,label+'.jpg')})}
  return {browser,out,temp,make,shot,close,errors,blocked}
}

// Read just the delivered offline discovery assets requested by the run.
export function unpack(tmp,entries) {
  if(!entries.every(s=>/^(?:index\.html|editor\.html|(?:play|reels)\/clip-\d+\.(?:html|mp4|jpg))$/.test(s)))throw Error('unexpected archive path')
  const target=path.join(tmp,'kit')
  const cmd=`$ErrorActionPreference='Stop'
$z=[IO.Compression.ZipFile]::OpenRead($env:ZC_ZIP)
try{
 foreach($name in ($env:ZC_MEMBERS -split ',')){
  $item=$z.GetEntry(('造场-离线创作套件/'+$name))
  if(!$item){throw "missing $name"}
  $dest=Join-Path $env:ZC_OUT $name
  [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest))
  [IO.Compression.ZipFileExtensions]::ExtractToFile($item,$dest,$false)
 }
}finally{$z.Dispose()}`
  execFileSync('pwsh',['-NoProfile','-NonInteractive','-Command',cmd],{windowsHide:true,env:{...process.env,ZC_ZIP:kit,ZC_OUT:target,ZC_MEMBERS:entries.join(',')}})
  return target
}

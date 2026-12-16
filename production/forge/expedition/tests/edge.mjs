// 单次隔离 Edge。仅加载本测试生成的 file: 页面，不开调试端口。
import {spawnSync} from 'node:child_process'
import {mkdtemp,readFile,writeFile,realpath,rm,mkdir} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
export async function headless(html,width=960,height=540){
  const tmp=fileURLToPath(new URL('./tmp/',import.meta.url))
  await mkdir(tmp,{recursive:true})
  const base=await realpath(tmp)
  const work=await mkdtemp(join(base,'render-'))
  const page=join(work,'play.html'),out=join(work,'result.png')
  assert.equal(dirname(await realpath(work)),base)
  const exe=process.env.GAME_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  await writeFile(page,html,{flag:'wx'})
  const args=['--headless=new','--no-first-run','--disable-background-networking','--disable-sync','--no-default-browser-check',
    '--disable-default-apps','--disable-gpu','--disable-extensions','--disable-crash-reporter','--disable-component-update',
    '--host-resolver-rules="MAP * ~NOTFOUND"','--window-size='+width+','+height,'--virtual-time-budget=300',
    '--user-data-dir="'+join(work,'profile')+'"','--screenshot="'+out+'"',pathToFileURL(page).href]
  const ps=[
    '$argsList=ConvertFrom-Json -InputObject $env:EXPEDITION_ARGS',
    '$p=Start-Process -FilePath $env:EXPEDITION_EDGE -ArgumentList $argsList -Wait -WindowStyle Hidden -PassThru',
    'exit $p.ExitCode'
  ].join('\n')
  const child=spawnSync('pwsh',['-NonInteractive','-Command',ps],{cwd:work,windowsHide:true,
    env:{...process.env,TMP:work,TEMP:work,EXPEDITION_EDGE:exe,EXPEDITION_ARGS:JSON.stringify(args),EXPEDITION_OUT:out},
    encoding:'utf8',timeout:90000,maxBuffer:2*1024*1024})
  if(child.error)throw child.error
  assert.equal(child.status,0,child.stderr)
  const result=await readFile(out)
  assert.equal(result.toString('ascii',1,4),'PNG')
  // 只清理本次 mkdtemp 创建的隔离配置。失败时不碰其他目录。
  assert.equal(dirname(await realpath(work)),base)
  await rm(work,{recursive:true,maxRetries:2})
  return result
}

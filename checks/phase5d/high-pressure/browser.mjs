// 可选的离线 Edge 演练，在本组临时目录生成独立配置和页面副本，不使用调试端口。
import {readFile,writeFile,mkdir,mkdtemp} from 'node:fs/promises'
import {inflateSync} from 'node:zlib'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {file} from './shared.mjs'

function exercise(expected){
  const el=id=>document.getElementById(id)
  const require=(ok,comment)=>{if(!ok){document.documentElement.dataset.issue=comment;throw Error(comment)}}
  let passed=0
  for(let i=0;i<el('case').options.length;i++){
    el('case').value=i
    for(const option of Array.from(el('route').options)){
      el('route').value=option.value
      el('route').onchange()
      el('position').value=el('position').max;el('position').oninput({target:el('position')})
      for(const [id,k] of [['leftstate','old'],['rightstate',option.value]]){
        const [status,score]=expected[i][k]
        require(el(id).dataset.state===status&&el(id).textContent.startsWith(score+'/'),i+' '+k)
      }
      passed++
    }
  }
  require(passed===expected.length*el('route').options.length,'cases')
  el('case').value=0;el('route').value='guide';el('case').onchange()
  el('override').click()
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowLeft'}))
  el('step').click()
  require(!el('pad').hidden&&el('rightkey').textContent==='←','manual input')
  window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowLeft'}))
  el('override').click()
  require(el('pad').hidden,'return to replay')
  el('death').click()
  require(el('position').value>0,'seek')
  el('route').value='block';el('route').onchange();el('moment').click()
  require(el('position').value>0,'intervention')
  el('route').value='guide';el('route').onchange()
  el('position').value=el('position').max;el('position').oninput({target:el('position')})
  require(passed===80,'expected number of scenarios')
  const success=document.createElement('div')
  success.style.cssText='position:fixed;left:0;top:0;background:#19ce72;color:#0d1b22;padding:1px 10px;font-size:12px;z-index:100'
  success.textContent='内部演练 · '+passed+' 组终态与接手操作通过'
  document.body.append(success)
}
const root=fileURLToPath(file('../../../.local/high-pressure/'))
await mkdir(root,{recursive:true})
const work=await mkdtemp(join(root,'viewer-'))
const expected=JSON.parse(await readFile(file('survival.json'),'utf8')).publicGrid.rows
  .filter(r=>!r.results.old.playable)
  .map(r=>Object.fromEntries(Object.entries(r.results).map(([k,s])=>[k,[s.status,s.score]])))
const source=await readFile(file('replay.html'),'utf8')
const probe=join(work,'test.html')
await writeFile(probe,source.replace('</html>','<script>('+exercise.toString()+')('+JSON.stringify(expected)+')</script></html>'),{flag:'wx'})
const shot=join(work,'end.png')
const exe=process.env.GAME_CHROME||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const args=['--headless=new','--no-first-run','--disable-background-networking','--disable-sync','--no-default-browser-check',
  '--disable-default-apps','--disable-gpu','--disable-extensions','--disable-crash-reporter','--disable-component-update',
  '--host-resolver-rules=MAP * ~NOTFOUND','--window-size=1320,790','--virtual-time-budget=800',
  '--user-data-dir='+join(work,'profile'),'--screenshot='+shot,pathToFileURL(probe).href]
// 等待 Edge 子进程全部结束再读图，不能将启动器退出视作演练完成。
const run=String.raw`
$flags=ConvertFrom-Json -InputObject $env:LOCAL_REPLAY_ARGS
$child=Start-Process -FilePath $env:LOCAL_REPLAY_EDGE -ArgumentList $flags -Wait -WindowStyle Hidden -PassThru
exit $child.ExitCode
`
const quoted=args.map(a=>a.startsWith('--host-resolver-rules=')?'--host-resolver-rules="MAP * ~NOTFOUND"':
  a.startsWith('--user-data-dir=')||a.startsWith('--screenshot=')?a.replace('=','="')+'"':a)
const child=spawnSync('pwsh',['-NonInteractive','-Command',run],{cwd:work,windowsHide:true,
  env:{...process.env,TMP:work,TEMP:work,LOCAL_REPLAY_EDGE:exe,LOCAL_REPLAY_ARGS:JSON.stringify(quoted)},
  encoding:'utf8',timeout:60000,maxBuffer:2*1024*1024})
if(child.error)throw child.error
assert.equal(child.status,0)
// Windows 的 Edge 可能不向管道写 --dump-dom。只在所有断言通过后才显示绿色标记。
// PNG 左上角首个 RGB 像素的各滤波预测值都为 0。只读，不改图。
console.log(shot)
const png=await readFile(shot),chunks=[]
assert.equal(png.toString('ascii',1,4),'PNG')
assert.ok([2,6].includes(png[25])&&png[24]===8)
for(let i=8;i<png.length;){
  const size=png.readUInt32BE(i)
  if(png.toString('ascii',i+4,i+8)==='IDAT')chunks.push(png.subarray(i+8,i+8+size))
  i+=size+12
}
const first=inflateSync(Buffer.concat(chunks)).subarray(1,4).toString('hex')
assert.equal(first,'19ce72','未显示全部终态、接手与跳转的通过标记')
console.log('Edge 终态对照',expected.length*10,'组。接手、输入、恢复回放和时间轴通过。')

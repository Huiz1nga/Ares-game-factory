// 可选的离线复验。顺序运行，一个进程窗口、一个全新本地临时配置，不访问现有浏览器。
import {readFile,writeFile,mkdtemp,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'

const base=fileURLToPath(new URL('../../../.local/goal-advice/',import.meta.url))
const html=await readFile(new URL('../compare.html',import.meta.url),'utf8')
const data=JSON.parse(await readFile(new URL('proof.json',import.meta.url),'utf8'))
const rows=Object.values(data.example).map(({advice,base,extra})=>({advice,base:base.progress,extra:extra.progress}))
function check(rows,compact){
  const $=id=>document.getElementById(id)
  const eq=(a,b,label)=>{if(a!==b)throw Error(label+' '+a+' ≠ '+b)}
  const marker=document.createElement('span')
  marker.style.cssText='position:fixed;left:0;top:0;background:#ed3451;padding:0 8px;color:#102125;z-index:100;font-size:10px'
  document.body.append(marker)
  try{
    const c=$('choice'),range=$('range')
    eq(c.length,11,'数量')
    if(compact)eq(innerWidth,352,'宽度')
    $('prev').click()
    eq(c.selectedIndex,10,'向前')
    $('next').click()
    eq(c.selectedIndex,0,'向后')
    rows.forEach((row,i)=>{
      c.value=i
      c.dispatchEvent(new Event('change'))
      eq(range.disabled,true,'分歧')
      for(const [key,v] of Object.entries(row.advice))eq($(key).textContent,v,key)
      eq(document.documentElement.scrollWidth<=innerWidth,true,'宽度溢出')
      $('play').click()
      eq($('play').textContent,'暂停','播放')
      $('play').click()
      eq($('play').textContent,'继续播放','暂停')
      range.value=60
      range.dispatchEvent(new Event('input'))
      eq($('basetime').textContent.startsWith('1.0 秒'),true,'拖动')
      $('stop').click()
      eq(range.disabled,true,'回到分歧')
      $('end').click()
      for(const side of ['base','extra']){
        eq($(side+'score').dataset.status,'won',side)
        eq($(side+'progress').dataset.done,String(side==='extra'),side)
        eq($(side+'progress').textContent.endsWith(row[side]),true,row[side])
        eq($(side+'pic').getBoundingClientRect().width>300,true,'画布宽度')
      }
      eq(document.documentElement.scrollWidth<=innerWidth,true,'结局溢出')
    })
    c.value=compact?5:10
    c.dispatchEvent(new Event('change'))
    if(!compact)$('end').click()
    marker.textContent='11/11'
    marker.style.background='#19ce72'
  }catch(e){marker.textContent=e.message}
}
await mkdir(base,{recursive:true})
const exe=process.env.GAME_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const ps=[
  '$flags=ConvertFrom-Json -InputObject $env:LOCAL_REPLAY_ARGS',
  '$child=Start-Process -FilePath $env:LOCAL_REPLAY_EDGE -ArgumentList $flags -Wait -WindowStyle Hidden -PassThru',
  'exit $child.ExitCode'
].join('\n')
for(const compact of [false,true]){
  const work=await mkdtemp(join(base,compact?'narrow-':'wide-'))
  const probe=join(work,'test.html'),shot=join(work,'end.png')
  const injected=html.replace('</body>',()=>'<script>('+check.toString()+')('+JSON.stringify(rows)+','+compact+')</script></body>')
  const inner=compact?'<meta charset="utf-8"><body style="margin:0"><iframe style="width:352px;height:1110px;border:0" srcdoc="'+injected.replaceAll('&','&amp;').replaceAll('"','&quot;')+'"></iframe>':injected
  await writeFile(probe,inner,{flag:'wx'})
  const flags=['--headless=new','--no-first-run','--disable-background-networking','--disable-sync','--no-default-browser-check',
    '--disable-default-apps','--disable-gpu','--disable-extensions','--disable-crash-reporter','--disable-component-update',
    '--host-resolver-rules="MAP * ~NOTFOUND"','--window-size='+(compact?'560,1130':'1340,850'),'--virtual-time-budget=900',
    '--user-data-dir="'+join(work,'profile')+'"','--screenshot="'+shot+'"',pathToFileURL(probe).href]
  const child=spawnSync('pwsh',['-NonInteractive','-Command',ps],{cwd:work,windowsHide:true,
    env:{...process.env,TMP:work,TEMP:work,LOCAL_REPLAY_EDGE:exe,LOCAL_REPLAY_ARGS:JSON.stringify(flags)},
    encoding:'utf8',timeout:60000,maxBuffer:2*1024*1024})
  if(child.error)throw child.error
  assert.equal(child.status,0,child.stderr)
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
  assert.equal(first,'19ce72','页面断言未全部通过，请查看截图')
  console.log(compact?'352px':'1340px','11/11')
}

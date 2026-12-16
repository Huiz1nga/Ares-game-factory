import path from 'node:path'
import fs from 'node:fs'
import {session,show,studio,digest,unpack} from './browser.mjs'

// Playwright black box. Only local delivered HTML, public video and subsequent downloads.
const id='run-'+Date.now(),s=await session(id)
const log={session:id,mode:'internal-offline',browser:s.browser.version(),inputs:{},downloads:[],steps:[],findings:[],errors:s.errors,blocked:s.blocked}
const flush=()=>fs.writeFileSync(path.join(s.out,'observations.json'),JSON.stringify(log,null,2)+'\n')
const sequence=['Space','ArrowRight','Space','ArrowRight','Space','ArrowLeft','Space','ArrowRight','Space','ArrowRight','Space','ArrowRight','Space','ArrowLeft','Space']
let p,touch,step,ctx=0
const pause=ms=>p.waitForTimeout(ms)
const open=async(file,mobile=true)=>{
  p=await s.make(file,mobile)
  touch=mobile
  log.steps.push({context:++ctx,file:path.basename(file),width:mobile?390:1366})
}
const tap=async(x,y)=>{await p.touchscreen.tap(x,y);await pause(310)}
const btn=async q=>{
  const b=p.getByRole('button',{name:q,exact:typeof q==='string'})
  if(touch)await b.tap()
  else await b.click()
  await pause(320)
}
async function keys(...seq){
  log.steps.push({context:ctx,keys:seq})
  for(const k of seq){await p.keyboard.press(k,{delay:76});await pause(210)}
}
const dl=async(q,name)=>{
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:7000}),btn(q)])
  const f=path.join(s.out,name+'.html')
  await d.saveAs(f)
  log.downloads.push({context:ctx,file:path.basename(f),original:d.suggestedFilename(),sha256:digest(f)})
  flush()
  return f
}
async function see(name,...need){
  step=name
  await s.shot(p,name)
  const lines=(await p.locator('body').innerText()).split('\n').map(l=>l.trim()).filter(l=>l&&l.length<145)
  const text=lines.join('\n')
  const missing=need.filter(q=>!q.test(text)).map(String)
  log.steps.push({context:ctx,photo:name+'.jpg',visible:lines.filter(l=>/进阶|满能|接手|接力|换走|升级|加牌|本局目标|星光|替换|试玩|从头|方向|带这一步|亲自玩|^\d+\s*\/\s*5$/.test(l)).slice(0,18),missing})
  console.log(name,missing.length?'check '+missing.join(' '):'captured')
  flush()
  return text
}
async function task(label,fn){
  step=label
  try{await fn();log.findings.push({label,complete:true})}
  catch(e){
    log.findings.push({label,complete:false,last:step,reason:e.message.slice(0,450)})
    console.error(label,step,e.message.slice(0,285))
    try{await s.shot(p,'stop-'+label)}catch{}
    process.exitCode=1
  }finally{flush()}
}
let received,noStep,team,mine
try {
  console.log(id)
  for(const f of [show,studio])log.inputs[path.basename(f)]=digest(f)
  await task('author',async()=>{
    await open(show)
    // Tap the third highlight, go straight to its choice, then take over.
    await tap(306,664)
    await tap(335,314)
    await see('01-clip')
    await tap(109,521)
    await pause(1120)
    await btn('接手这一步')
    await btn('向左')
    await btn('确认')
    await see('02-author',/^2 \/ 5$/m,/确认换走潮鲸/,/接手时 1 \/ 5/)
    received=await dl(/导出接力版/,'a-direct')
  })
  await task('remix',async()=>{
    await open(received,false)
    await see('03-first-recipient',/收到的接力点进度 1 \/ 5/,/再次下载不会转发/)
    await btn('接手这一步')
    await keys('ArrowLeft','Space')
    await see('04-replayed',/^2 \/ 5$/m,/确认换走潮鲸/)
    // Only the advanced rule changes. Separately opt in to describing the change.
    await p.getByRole('checkbox',{name:/进阶目标/}).check()
    await p.getByRole('checkbox',{name:/附上改动说明/}).check()
    await pause(200)
    await btn('用原选择试新规则')
    await see('05-preview',/尚未附上接力点/,/朋友将从头开始/)
    noStep=await dl(/下载我的版本/,'b-settings')
    await btn('附上团队的这一步')
    team=await dl(/下载我的版本/,'b-team')
    await btn('从头玩')
    await btn('开始试玩')
    await keys(...sequence)
    await see('06-own-choice',/^2 \/ 5$/m,/满能加成 1\/3/,/确认换走潮鲸/)
    await btn(/更新接力点|留给朋友这一步/)
    await see('07-recorded',/进度 2 \/ 5/,/满能加成 1\/3/)
    mine=await dl(/导出接力版/,'b-upgrade')
  })
  if(mine)await task('choice',async()=>{
    await open(mine)
    await see('08-second-recipient',/收到的改动/,/进度 2 \/ 5/,/满能加成 1\/3/)
    await btn(/这一步怎么选/)
    await btn('A 向左')
    await pause(1900)
    await btn('B 向右')
    await pause(1900)
    await see('09-comparison',/星光 5 · 能量 2/,/星光 1 · 能量 4/)
    await btn(/从这一步亲自玩/)
    for(const [k,label] of [['ArrowLeft','left'],['ArrowRight','right']]){
      if(label==='right')await btn('回到接力点')
      await btn('接手这一步')
      await keys(k,'Space')
      await see(label+'-select',/^2 \/ 5$/m,/满能加成 1\/3/)
      await keys('ArrowLeft','Space')
      await see(label+'-play',/^2 \/ 5$/m,/满能加成 1\/3/)
    }
  })
  if(noStep)await task('settings',async()=>{
    await open(noStep)
    await see('10-settings',/开始试玩/,/满能加成 0\/3/)
    await btn('开始试玩')
    await keys('Space')
    await see('11-settings-started',/^0 \/ 5$/m)
  })
  if(team)await task('team',async()=>{
    await open(team)
    await see('12-team',/进度 1 \/ 5/,/满能加成 0\/3/)
    await btn('接手这一步')
    await btn('向左')
    await btn('确认')
    await see('13-team-started',/^2 \/ 5$/m)
  })
  if(mine)await task('workbench',async()=>{
    await open(studio,false)
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),btn(/打开朋友的版本/)])
    await chooser.setFiles(mine)
    await pause(1200)
    await see('14-studio',/有接力进度/)
  })
  await task('discovery',async()=>{
    const files=['index.html','editor.html','play/clip-01.html','reels/clip-01.mp4']
    const dir=unpack(s.temp,files)
    for(const f of files)log.inputs['discovery/'+f]=digest(path.join(dir,f))
    await open(path.join(dir,'index.html'),false)
    await pause(2580)
    await see('15-discovery',/从这儿接手/)
    await p.getByText(/从这儿接手/).first().click()
    await pause(1250)
    p=p.context().pages().at(-1)
    await p.getByText('接手游戏',{exact:true}).click()
    await p.keyboard.press('ArrowRight',{delay:255})
    await pause(250)
    await p.getByText('暂停',{exact:true}).last().click()
    await pause(215)
    await see('16-drive-paused',/带这一步去改/)
    await p.getByText(/带这一步去改/).last().click()
    await pause(1350)
    p=p.context().pages().at(-1)
    await see('17-drive-workbench',/从接力点开始/)
    const drive=await dl(/导出接力版/,'drive')
    await open(drive)
    await see('18-drive-received',/收到的接力点进度/)
    await btn('接手这一步')
    await p.keyboard.press('ArrowRight',{delay:220})
    await pause(80)
    await btn('暂停')
    await see('19-drive-started',/已暂停|继续游戏/)
  })
}finally{
  log.missing=log.steps.filter(t=>t.missing?.length).map(t=>t.photo)
  if(log.missing.length||s.errors.length||s.blocked.length)process.exitCode=1
  console.log({observed:log.findings,missing:log.missing,errors:s.errors,blocked:s.blocked})
  flush()
  await s.close()
}

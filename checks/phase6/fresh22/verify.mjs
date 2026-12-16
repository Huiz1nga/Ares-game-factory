import {visit} from './surface.mjs'
import {digest} from '../fresh20/browser.mjs'
const run='run-'+Date.now()
console.log(run)
const {go,view,button,btn,txt,tap,pause,shot,dl,write,close,audit,page,local}=await visit(run)
const frame=()=>page().frameLocator('iframe:visible').first()
const hold=async(key,ms)=>{
  audit.events.push({n:audit.contexts.length,hold:key,ms})
  await page().keyboard.press(key,{delay:ms})
}
const check=async(label,...criteria)=>{
  const text=await shot(label)
  const missing=criteria.filter(q=>!q.test(text)).map(String)
  const lines=text.split('\n').map(t=>t.trim()).filter(t=>t.length<152&&/灯油|秒操作|接手点|接力点|已接到|已交|下一单|报价|到账|原目标|改动|出题|扣4秒|单 ·|保留|推演|沙石镇|短途旅行|饥荒联机版|片头|片尾|原片|[0-9]\.[0-9].* s|单$|(?:[0-9] \/ [0-9])$/.test(t)).slice(0,34)
  audit.checks.push({label,missing,lines})
  if(missing.length)process.exitCode=1
  console.log(label,...missing)
  write()
  return text
}
const task=async(name,fn)=>{
  try{await fn();audit.results.push({name,ran:true})}
  catch(error){
    const problem=error.message.slice(0,300)
    audit.results.push({name,ran:false,problem})
    console.error(name,problem)
    await shot('stop-'+name).catch(()=>{})
    process.exitCode=1
  }
  write()
}
const proof=async(label,inFrame=false)=>{
  const locator=inFrame?frame().getByRole('button',{name:/导出这段和游戏/}):button(/下载挑战版/)
  const [d]=await Promise.all([page().waitForEvent('download',{timeout:8000}),locator.tap()])
  const file=label+'.html'
  await d.saveAs(local(file))
  audit.files.push({n:audit.contexts.length,file,suggested:d.suggestedFilename(),sha256:digest(local(file))})
  await pause(310)
}
async function cake(){
  await go('discover')
  await tap(250,94)
  await tap(192,133)
  await pause(970)
}
audit.results=[]
audit.checks=[]
audit.facts={}
audit.started=new Date().toISOString()
try{
  await task('reel',async()=>{
    await go('start')
    await check('01-start',/看实录，换我玩/,/剪刚才几秒/)
    await tap(94,540)
    await view()
    await pause(730)
    await btn('暂停')
    const clock=t=>t.match(/\d+\.\d+ \/ 5\.25 s/)?.[0]
    const before=clock(await check('02-pause',/从片头接手/))
    await tap(230,395)
    const after=clock(await check('03-seek',/从片头接手/))
    audit.facts.teamSeek={before,after}
    await tap(108,593)
    await view()
    await check('04-take',/营灯 1 \/ 5/,/点亮 5 盏灯/)
    await tap(201,551)
    await hold('ArrowUp',1450)
    await pause(320)
    await check('05-play',/^1 \/ 5$/m,/蓝泉/)
    await tap(49,644)
    await tap(337,103)
    await pause(620)
    await tap(69,132)
    await tap(42,540)
    await check('06-edit',/目标 5 → 3/,/附上原目标 5/)
    await tap(185,632)
    await pause(710)
    await check('07-restart',/点亮 3 盏灯/,/开始试玩/)
    await tap(193,325)
    await hold('ArrowUp',1300)
    await hold('ArrowLeft',430)
    await hold('ArrowUp',1070)
    await hold('ArrowRight',430)
    await hold('ArrowUp',1350)
    await pause(300)
    await hold('ArrowRight',695)
    await hold('ArrowUp',845)
    await pause(730)
    const at=await check('08-lamp',/剪刚才几秒/)
    audit.facts.editedScore=at.match(/^\d \/ 3$/m)?.[0]||'未能读出'
    await hold('Escape',76)
    await pause(180)
    await tap(179,530)
    await check('09-trim',/我的操作/,/接手点/,/导出这段和游戏/)
    const box=await frame().getByRole('slider').last().boundingBox()
    if(!box)throw Error('未见接手点滑块')
    await tap(Math.round(box.x+box.width*.70),Math.round(box.y+box.height/2))
    const sent=await check('10-pin',/接手点/,/片尾/)
    const time=t=>t.match(/游戏时间 [0-9.]+ – [0-9.]+ 秒/)?.[0]
    await proof('mine',true)
    await go('mine.html')
    await check('11-received',/收到的目标改动\s*5 → 3/,/点亮 3 盏灯/,/回放不计分/)
    await btn(/看.*秒操作/)
    await pause(740)
    await tap(254,510)
    const opened=await check('12-recipient-seek',/收到的操作/,/回到片头，换我玩/)
    audit.facts.window={sent:time(sent),opened:time(opened)}
    await btn('回到片头，换我玩')
    await check('13-return-head',/已回到片头/,/接手这一步/)
    await hold('ArrowRight',410)
    await hold('ArrowUp',844)
    await pause(815)
    const r=await check('14-own-play',/接手时/)
    audit.facts.guestScore=r.match(/^\d \/ 3$/m)?.[0]||'未能读出'
    await hold('Escape',76)
  })
  await task('scrub',async()=>{
    await cake()
    await tap(33,354)
    await tap(151,360)
    await check('15-late',/同款蛋糕/,/从这儿接手/,/从险处接手/)
    await tap(324,356)
    await pause(990)
    await check('16-late-taken',/已接到 2 \/ 5 单/,/从片中出题/)
    await tap(109,682)
    await view()
    await check('17-reset',/片中 1\/5 · 库存 1 · 9 币/,/卖掉第二块蛋糕/)
    await btn('从这一步出题')
    await check('18-prompt',/下载挑战版/)
    await proof('from-film')
    await go('from-film.html')
    await check('19-film-file',/已交 1 \/ 5 单/,/随附挑战/)
  })
  await task('decision',async()=>{
    await cake()
    await check('20-list',/从险处接手/,/2\.00 s/)
    await tap(120,551)
    await pause(970)
    await check('21-choice',/已接到 1 \/ 5 单/,/报四币/)
    await tap(192,402)
    await tap(317,556)
    await pause(230)
    await check('22-high',/报价太高/,/扣4秒/)
    await tap(49,499)
    await tap(281,153)
    await pause(450)
    await tap(246,555)
    await tap(319,554)
    await pause(250)
    await check('23-low',/^2 \/ 5$/m,/到账4币/,/带我的进度/)
    await tap(52,493)
    await tap(210,689)
    await view()
    await check('24-kept',/已留 2\/5 · 库存 0 · 13 币/,/从这一步出题/)
    await txt('这三款各自改变了什么？有哪些没做到？')
    await check('25-sources',/沙石镇时光/,/饥荒联机版/,/短途旅行/,/参数为设计推演/,/目标 5 分/)
    await btn('从这一步出题')
    await check('26-prompt',/交单时再留一份蛋糕/,/从同一刻开始/)
    await proof('from-player')
    await go('from-player.html')
    await check('27-player-file',/已交 2 \/ 5 单/,/交单时再留一份蛋糕/,/完成 5 笔订单/)
    for(const k of ['接手这一步','向左','向左','确认','确认','向右','确认','确认','向右','向上','确认'])await btn(k)
    await check('28-finished',/小挑战完成/,/已交 3 单 · 10 币 · 成品 1 份/,/^3 \/ 5$/m)
  })
}finally{
  if(audit.files.length!==3||audit.faults.length||audit.blocked.length)process.exitCode=1
  for(const f of audit.files)if(digest(local(f.file))!==f.sha256||!audit.contexts.some(x=>x.offline&&x.file===f.file))process.exitCode=1
  audit.ended=new Date().toISOString()
  console.log(audit.results,audit.facts,audit.faults,audit.blocked)
  await close()
}

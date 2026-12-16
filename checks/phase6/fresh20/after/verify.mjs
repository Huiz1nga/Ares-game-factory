import {visit} from './surface.mjs'

const id='run-'+Date.now()
console.log(id)
const s=await visit(id)
const {go,view,read,button,btn,keys,pause,shot,dl,close,audit}=s
audit.started=new Date().toISOString()
audit.stages=[]
audit.checks=[]
const see=async (label,required=[],excluded=[])=>{
  const t=await shot(label)
  const problem=[...required.filter(x=>!x.test(t)).map(x=>'missing '+x),...excluded.filter(x=>x.test(t)).map(x=>'unexpected '+x)]
  audit.checks.push({label,problem})
  console.log(label,problem.join(', '))
  if(problem.length)process.exitCode=1
  return t
}
const stage=async (name,run)=>{
  try{
    await run()
    audit.stages.push({name,ran:true})
  }catch(e){
    process.exitCode=1
    audit.stages.push({name,ran:false,reason:e.message.slice(0,270)})
    console.log(name,e.message.slice(0,270))
    await shot('stop-'+name).catch(()=>{})
  }
  s.write()
}
const tapAll=async(...names)=>{for(const n of names)await btn(n)}
const enter=async()=>{
  await go()
  const stop=button('停在选择前')
  if(await stop.isVisible())await btn('停在选择前')
  await btn(/亲自接手/)
  await view()
}
const fork=async()=>tapAll('接手这一步','向左','确认')
const repeat=async file=>{await go(file);await see('received-'+file.split('.')[0],[/收到的接力点进度 2 \/ 5/])}
const startedAtZero=async label=>{
  await see(label,[/开始试玩/],[/收到的接力点|随附挑战/])
  await btn('开始试玩')
  await keys('Space')
  await see(label+'-played',[/^0 \/ 5$/m])
}
try{
  await stage('author',async()=>{
    await enter()
    await see('01-source',[/下一张点亮灯/,/片中 1\/5/])
    await fork()
    await see('02-current',[/小挑战完成/,/尚未更新/,/当前 2\/5/,/片中 1\/5/])
    await btn(/更新到当前/)
    await see('03-pin',[/进度 2 \/ 5/,/已留 2\/5/])
    await dl(/导出接力版/,'upgrade.html')
    if(await button('继续游戏').isVisible())await btn('继续游戏')
    await tapAll('向左','确认')
    const current=await see('04-same-score',[/森冠已替换苔鹿/,/^2 \/ 5$/m])
    audit.sameScoreDisplay=current.split('\n').filter(x=>/已附接力点|已截取|尚未更新|将从|已留|更新接力点/.test(x)).map(x=>x.slice(0,100))
    await dl(/导出接力版/,'before-update.html')
    await btn(/更新接力点|更新到当前/)
    await see('05-repin',[/进度 2 \/ 5/])
    await dl(/导出接力版/,'after-update.html')
  })
  await stage('same-score',async()=>{
    await repeat('before-update.html')
    await btn(/这一步怎么选/)
    await see('06-previous-decision',[/这次升级/,/选森冠/,/选金羽/])
    await repeat('after-update.html')
    await btn(/这一步怎么选/)
    await see('07-updated-decision',[/同一手牌/],[/这次升级/])
  })
  await stage('remove',async()=>{
    await enter()
    await fork()
    await see('08-before-remove',[/尚未更新/,/确认换走潮鲸/])
    await btn('移除')
    await see('09-removed',[/保留当前局面/,/^2 \/ 5$/m,/从头开始/])
    await dl(/导出分享版|导出可改版/,'removed.html')
    if(await button('继续游戏').isVisible())await btn('继续游戏')
    await tapAll('向右','确认')
    await see('10-resumed',[/金羽已替换日隼/,/^2 \/ 5$/m])
    await go('removed.html')
    await startedAtZero('11-removed-export')
  })
  await stage('upgrade',async()=>{
    await repeat('upgrade.html')
    await btn(/这一步怎么选/)
    await see('12-choice',[/这次升级/,/选森冠/,/选金羽/])
    await btn(/选森冠/)
    await pause(1700)
    await see('13-one',[/换入 森冠 · 换走 苔鹿/])
    await btn(/选金羽/)
    await pause(1700)
    await see('14-both',[/换入 森冠 · 换走 苔鹿/,/换入 金羽 · 换走 日隼/],[/星光 \d · 能量/])
    await btn('从这一步亲自玩')
    for(const [side,key,expected] of [['a','ArrowLeft',/森冠已替换苔鹿/],['b','ArrowRight',/金羽已替换日隼/]]){
      if(side==='b')await btn('回到接力点')
      await btn('接手这一步')
      await keys(key,'Space')
      await see('15-picked-'+side,[expected,/^2 \/ 5$/m])
      await keys('Space')
      await see('16-followup-'+side)
    }
  })
  await stage('no-forward',async()=>{
    await go('upgrade.html',false)
    await btn('接手这一步')
    await keys('ArrowLeft','Space','Space')
    await see('17-personal',[/再次下载不会转发收到的操作/,/朋友将从头开始/],[/更新接力点|留给朋友这一步/])
    await dl(/下载我的版本/,'next-player.html')
    await go('next-player.html')
    await startedAtZero('18-no-forward')
  })
  await stage('juice',async()=>{
    await go()
    await btn('出难题')
    await btn(/沙海果汁铺/)
    if(await button('停在选择前').isVisible())await btn('停在选择前')
    await see('19-juice',[/交完第一单，留一瓶现货/])
    await btn(/亲自接手/)
    await view()
    await btn(/出题/)
    await btn(/交完两单/)
    await see('20-select',[/交完两单，至少有 22 币和一瓶果汁/,/下载挑战版/])
    await dl(/下载挑战版/,'two-orders.html')
    await go('two-orders.html')
    await see('21-challenge',[/随附挑战/,/交完两单，至少有 22 币和一瓶果汁/,/已交 0 \/ 5 单/])
    await btn('看提示')
    await see('22-hint',[/收到的操作只留在本机/],[/下载挑战版/])
    await btn('从起点试这题')
    for(const replenish of [false,true]){
      if(replenish)await btn('重试这题')
      if(await button('接手这一步').isVisible())await btn('接手这一步')
      await tapAll('向上','确认','向左','向左','确认','向右','确认')
      if(replenish){
        await tapAll('向左','确认')
        await pause(2830)
        await btn('确认')
        await pause(3150)
        await btn('确认')
        await tapAll('向右','确认')
      }
      await tapAll('向右','向下','确认')
      await pause(300)
      if(!replenish)await see('23-empty',[/这次没达成/,/已交 2 单 · 22 币 · 剩 0 瓶/])
      else await see('24-stock',[/小挑战完成/,/已交 2 单 · 22 币 · 剩 1 瓶/])
    }
    await dl(/下载我的版本/,'ordinary.html')
    await go('ordinary.html')
    await startedAtZero('25-ordinary')
  })
}finally{
  console.log('Stages',audit.stages,'same-score',audit.sameScoreDisplay,'faults',audit.faults,'blocked',audit.blocked)
  if(audit.blocked.length||audit.faults.length)process.exitCode=1
  audit.ended=new Date().toISOString()
  await close()
}

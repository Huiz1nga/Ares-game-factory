import {match,open,design} from './flows.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const io=await open(process.argv[2])
const {p,dir,record,step,change,action,choose,show,extract,fresh,play,bring,snap,download,wait,compare,playFilm,finish}=io
const checks=record.checks={}
await finish(async()=>{
  await fresh()
  await action('.cta a.solid','/studio/forge/')
  record.picks=[]
  for(const name of ['光遇','极限竞速 地平线 5','无人深空'])record.picks.push(await choose(name))
  const base=await step('independent')
  const target=await change('#target [data-value="3"]','short')
  await snap('short','#compare')
  const goalPair=await compare('goalPair')
  checks.targetGeneric=target.compare==='试两版画面或手感'&&!goalPair.preview.before.offered.some(t=>t.includes('上次的版本'))
  const five=await change('#undo','five')
  const short=await change('#redo','redoShort')
  checks.shortUndo=match(five,base)&&match(short,target)&&target.score==='0 / 3'
  const guide=await download('#json','guide','json')
  const independent=JSON.parse(guide)
  assert.ok(!independent.clip)
  await play('shortTrial')
  const source=await playFilm('clip')
  const art=await change('[data-quick=world]','snow')
  const artPair=await compare('artPair',true)
  checks.worldPrior=art.compare==='对比上版画面'&&artPair.preview.before.choice.includes('上次的版本')&&artPair.preview.before.choice.includes(source.roles[1])
  await play('beforeSave')
  await action('#keep')
  const saved=await extract('saved')
  await snap('saved','#remix-panel')
  await download('#portable','v1')
  const linked=JSON.parse(await download('#json','linked','json'))
  record.design=design(linked)
  const feel=await change('[data-quick=feel]','feel')
  const feelPair=await compare('feelPair')
  checks.feelPrior=feel.compare==='对比上版手感'&&feelPair.preview.before.choice.includes('上次的版本')&&feelPair.preview.before.choice.includes(art.roles[2])
  const undoFeel=await change('#undo','undoFeel')
  checks.reverted=match(undoFeel,art)&&art.origin===source.origin&&undoFeel.keeper===saved.keeper
  for(const [key,bytes] of [['cut',guide.subarray(0,guide.length-33)],['invalid',JSON.stringify({...independent,ids:['nonexistent-k-probe',...independent.ids.slice(1)]})]]){
    const path=new URL(key+'.json',dir)
    await writeFile(path,bytes,{flag:'wx'})
    const after=await bring(path,key)
    checks[key]=after.notice.includes('导入失败')&&after.origin===saved.origin&&after.save===undoFeel.save&&match(after,saved)&&after.redo===undoFeel.redo
    if(key==='invalid')await snap('invalid','#notice')
  }
  const canStillRedo=await change('#redo','afterBadRedo')
  await change('#undo','afterBadUndo')
  checks.redoIntact=match(canStillRedo,feel)
  const imported=await bring(new URL('guide.json',dir),'imported')
  await snap('imported','#notice')
  checks.cleanImport=match(imported,target)&&!imported.origin&&!imported.keep&&!imported.linked&&!imported.restore&&!imported.detach
  const before=await change('#undo','undoImport')
  const again=await change('#redo','redoImport')
  await p.reload({waitUntil:'domcontentloaded'})
  const restored=await step('refreshImport')
  checks.reversibleImport=match(before,saved)&&before.origin===source.origin&&match(again,target)&&!again.origin&&match(restored,target)&&!restored.origin
  await action('#undo')
  await show('#remix-panel')
  record.directIdeaVisible=await p.locator('#idea').isVisible()
  if(record.directIdeaVisible)await action('#idea')
  else{
    await action('header .brand','/')
    await action('a.say','/studio/forge/')
  }
  await show('#brief[open]')
  record.idea='做一个在夜色都市里左右跑、跳上平台的小游戏，操控灵敏。'
  await p.locator('#words').fill(record.idea)
  await action('#local')
  await show('#apply')
  record.suggestion=await p.locator('#suggestion').innerText()
  const created=await change('#apply','idea')
  const orig=await change('#undo','undoIdea')
  const newAgain=await change('#redo','redoIdea')
  checks.idea=!created.origin&&!created.linked&&!created.keep&&created.roles.every(t=>record.suggestion.includes(t))&&match(orig,saved)&&orig.origin===saved.origin&&match(newAgain,created)&&!newAgain.origin
  await change('#undo','savedBeforeDetach')
  const standalone=await change('[data-independent]','standalone')
  await snap('standalone','#notice')
  const detachedJSON=JSON.parse(await download('#json','detached','json'))
  checks.separate=match(standalone,saved)&&!standalone.linked&&!standalone.origin&&!standalone.keep&&!standalone.restore&&standalone.notice.includes('独立')
  checks.designKept=JSON.stringify(design(detachedJSON))===JSON.stringify(design(linked))
  const back=await change('#undo','undoSeparate')
  const next=await change('#redo','redoSeparate')
  checks.reversibleDetach=match(back,saved)&&back.keeper===saved.keeper&&back.origin===saved.origin&&match(next,saved)&&!next.origin
  const altered=await change('#target [data-value="7"]','altered')
  checks.separateEdit=altered.score==='0 / 7'&&!altered.origin
  await play('alteredPlay')
  console.log(checks)
})

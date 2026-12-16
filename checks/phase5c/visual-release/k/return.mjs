import {open,match,report,design} from './flows.mjs'
import {place} from './session.mjs'
import assert from 'node:assert/strict'
const [prior,label]=process.argv.slice(2)
const d=await report(prior)
const io=await open(label,{prior,tomorrow:true})
const {p,record,fresh,action,step,change,snap,extract,download,play,shelf,finish,bring}=io
const checks=record.checks={}
await finish(async()=>{
  await fresh()
  assert.notEqual(d.day,record.day)
  await action('nav a[href="/studio/forge/"]','/studio/forge/')
  const draft=await step('draft')
  checks.revisitDraft=match(draft,d.steps.altered)&&draft.score==='0 / 7'&&!draft.origin
  await snap('draft','.preview-title')
  record.mine=await shelf()
  await snap('mine')
  await action('.edit-card a','/studio/forge/')
  const kept=await step('kept')
  checks.separateShelf=record.mine.length===1&&match(kept,d.steps.saved)&&kept.keeper===d.steps.saved.keeper&&kept.origin===d.steps.saved.origin&&kept.score==='0 / 5'
  const actual=JSON.parse(await download('#json','shelf','json'))
  assert.deepEqual(design(actual),d.design)
  await play('tryKept')
  const standalone=await bring(new URL('guide.json',place(prior)),'import')
  const undo=await change('#undo','before')
  const redo=await change('#redo','after')
  await p.reload({waitUntil:'domcontentloaded'})
  const reloaded=await step('reload')
  checks.guideRecovered=[standalone,redo,reloaded].every(s=>match(s,d.steps.short)&&!s.origin&&!s.linked&&!s.keep&&!s.restore)&&undo.origin===kept.origin&&match(undo,kept)
  await play('tryIndependent')
  record.shelfAgain=await shelf()
  checks.noNewSource=JSON.stringify(record.shelfAgain)===JSON.stringify(record.mine)&&!record.shelfAgain.some(s=>s.includes(standalone.title))
  await action('header .brand','/')
  await action('nav a[href="/studio/forge/"]','/studio/forge/')
  const back=await step('workbench')
  checks.draftAfterMine=match(back,standalone)&&!back.linked
  console.log(checks)
})

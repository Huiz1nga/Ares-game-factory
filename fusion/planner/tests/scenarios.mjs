import assert from 'node:assert/strict'
import {findGame, SOURCE, INTAKE, blank} from '../planner.mjs'

// Each launch uses the probe's isolated profile. The browser selects each
// reference through the visible catalogue, never by injecting a final plan.
export async function scenarios({width,screen,goto,click,js,write,waitFor,snap,set,read,oldDraft,draftKey}) {
  const phone=width<768
  const suffix=phone?'mobile':'desktop'
  await screen(width,phone?844:930)
  const get=s=>'document.querySelector('+JSON.stringify(s)+')'
  const text=s=>js(get(s)+'.innerText')
  const choose=(id,key)=>'[data-act="pick"][data-m="'+id+'"][data-priority="'+key+'"]'
  const row=id=>'.entry[data-m="'+id+'"]'
  const change=(id,key)=>click(choose(id,key))
  const inspect=async id=>{
    await click((await js('document.querySelectorAll("article").length'))?'.vacancy':'#intro [data-act=search]')
    await write('#query',findGame(id).title)
    await click('[data-act=game][data-g="'+id+'"]')
  }
  const pick=async(id,moment,priority='prefer')=>{
    await inspect(id)
    await change(moment,priority)
  }
  const reset=async()=>{
    await set(SOURCE,blank())
    await goto()
    assert.equal(await read(INTAKE),null)
  }
  await reset()
  await pick('C1','C1-grid')
  await pick('F7','F7-strict','must')
  await inspect('A1')
  assert.match(await text(choose('A1-forgiving','must')),/有冲突/)
  await change('A1-forgiving','must')
  assert.match(await text(row('A1-forgiving')),/有冲突/)
  assert.match(await text(row('F7-strict')),/有冲突/)
  await click('#next')
  assert.equal(await js(get('#modal')+'.open'),false)
  assert.equal(await read(INTAKE),null)
  await change('F7-strict','exclude')
  assert.match(await text('#live'),/可试玩/)
  await click('#undo')
  assert.match(await text('#live'),/有冲突/)
  console.log(suffix,'① 互斥锁定、作者取舍、撤销通过')

  await reset()
  await pick('H1','H1-garden')
  await pick('C6','C6-ink')
  const noMan='lore-no-mans-sky'
  const landing=findGame(noMan).moments.find(m=>m.label==='星球着陆').id
  await inspect(noMan)
  assert.match(await text('.choice[data-m="'+landing+'"]'),/仅入设计单/)
  assert.match(await text(choose(landing,'must')),/阻止试玩/)
  await snap('choices-'+suffix)
  await change(landing,'prefer')
  assert.match(await text(row(landing)),/仅入设计单/)
  await click('#next')
  assert.match(await text('#modal'),/星球着陆/)
  assert.match(await text('#modal'),/暮色 → 墨线/)
  assert.equal(await js(get('[data-act=send]')+'.disabled'),true)
  await click('[data-act=jump][data-m="'+landing+'"]')
  assert.equal(await js('document.activeElement.dataset.m'),landing)
  await change(landing,'must')
  assert.match(await text('#live'),/暂不能试玩/)
  await click('#undo')
  assert.match(await text('#live'),/部分可试玩/)
  assert.equal(await read(INTAKE),null)
  console.log(suffix,'② 星球着陆仅记设计单、墨线生效、未同意不发送通过')

  await reset()
  await pick('D3','D3-grid')
  await inspect('G7')
  assert.match(await text('.choice[data-m="G7-calm"]'),/与默认一致/)
  await change('G7-calm','prefer')
  await pick('A2','A2-long')
  assert.match(await text(row('A2-long')),/5 → 7/)
  assert.match(await text(row('G7-calm')),/与默认一致/)
  await click('#next')
  assert.match(await text('#modal'),/与默认一致/)
  assert.match(await text('#modal'),/18 → 15/)
  await snap('review-'+suffix)
  await click('[data-act=jump][data-m="G7-calm"]')
  await change('G7-calm','exclude')
  assert.match(await text(row('G7-calm')),/18 → 15/)
  await click('#undo')
  assert.match(await text(row('G7-calm')),/与默认一致/)
  await change('G7-calm','exclude')
  await js('document.querySelector("#toast").hidden=true')
  if(!phone) await js('scrollTo(0,0)')
  await snap('deltas-'+suffix)
  await click('#next')
  assert.match(await text('#modal .overall'),/18 → 15/)
  assert.deepEqual(JSON.parse(await read(SOURCE)),blank())
  assert.equal(await read(INTAKE),null)
  assert.deepEqual(await js(`JSON.parse(localStorage.getItem('${draftKey}'))`),oldDraft)
  await click('[data-act=send]')
  await waitFor('!!document.querySelector(\'[data-do="use-incoming"]\')')
  await click('[data-do="use-incoming"]')
  await waitFor('!!document.querySelector(\'.preview [data-do="play"]\')')
  assert.deepEqual(await js("JSON.parse(localStorage.getItem('zaochang.studio.v1.shelf'))[0].data"),oldDraft)
  assert.equal(await read(INTAKE),null)
  await click('.preview [data-do="play"]')
  await waitFor('document.querySelector("#game-state")?.textContent==="试玩中"')
  assert.match(await text('#game'),/余\s*15\s*步/)
  assert.match(await text('#game'),/0\s*\/\s*7/)
  await click('.playing [data-do="preview"]')
  await click('.preview [data-do="planner"]')
  await waitFor('location.pathname==="/fusion/planner/" && document.querySelectorAll(".entry").length===3')
  assert.match(await text(row('G7-calm')),/18 → 15/)
  assert.equal(JSON.parse(await read(SOURCE)).picks[1].priority,'exclude')
  console.log(suffix,'③ 开局 15 步、7 个目标、原稿保存、真实试玩与返回通过')
  // Restore just the synthetic keys created by this probe for the next run.
  await js(`localStorage.setItem('${draftKey}',${JSON.stringify(JSON.stringify(oldDraft))});sessionStorage.removeItem('${SOURCE}')`)
  await goto()
}

import assert from 'node:assert/strict'
import {examples} from '../../../production/deck/tests/delivery-cases.mjs'
import {INTAKE,SOURCE,adjust} from '../planner.mjs'

const example=examples.find(e=>e.name==='B').draft
const split={text:'选航道，控制速度，或是组牌，选路线，送三单，允许重选一次',picks:[]}
const noDeck={text:'不要组牌，选航道，控制速度。',picks:[]}
const joint={text:'选航道，控制速度，组牌，两种必须同一局。',picks:[]}
const unsupported=adjust({text:'组牌，送三单',picks:[]},'D5','D5-play-av4vbb','must')

export async function deckScenarios({width,screen,goto,click,js,waitFor,snap,set,read,oldDraft,draftKey}) {
  const phone=width<768
  const proof={width,device:phone?'touch simulation':'mouse simulation',sample:'B',background:'isolated synthetic data'}
  const get=s=>'document.querySelector('+JSON.stringify(s)+')'
  const text=s=>js(get(s)+'.innerText')
  const has=s=>waitFor('!!'+get(s))
  const shot=async name=>snap('deck-'+width+'-'+name)
  const close=()=>click('#modal [data-act=close]')
  const reset=async packet=>{
    await goto()
    await js(`localStorage.setItem('${draftKey}',${JSON.stringify(JSON.stringify(oldDraft))})`)
    await set(SOURCE,packet)
    await goto()
    assert.equal(await read(INTAKE),null)
    assert.equal(await js(get('#idea')+'.value'),packet.text)
  }
  const openStudio=async packet=>{
    assert.equal(await read(INTAKE),null)
    assert.deepEqual(JSON.parse(await read(SOURCE)),packet)
    await click('#modal [data-act=send]')
    await has('[data-do=use-incoming]')
    assert.deepEqual(JSON.parse(await read(INTAKE)),packet)
    assert.deepEqual(await js(`JSON.parse(localStorage.getItem('${draftKey}'))`),oldDraft)
    await click('[data-do=use-incoming]')
    await has('.preview .quote')
    assert.equal(await text('.preview .quote'),packet.text)
    assert.deepEqual(await js("JSON.parse(localStorage.getItem('zaochang.studio.v1.shelf'))[0].data"),oldDraft)
    assert.equal(await read(INTAKE),null)
  }
  await screen(width,phone?844:940)

  await reset(example)
  const core='.entry[data-g=D5]'
  proof.core=await text(core)
  assert.match(proof.core,/每站选一张牌/)
  assert.doesNotMatch(proof.core,/仅入设计单|暂未支持/)
  assert.match(await text('.entry[data-g=G3]'),/仍为薄荷/)
  assert.match(await text('.entry[data-g="west-cs-2"]'),/重选次数 · 1 → 0/)
  await click('[data-act=more][data-g=D5]')
  assert.match(await text('.choice[data-m="D5-play-av4vbb"]'),/组牌未支持/)
  assert.doesNotMatch(await text('.choice[data-m="D5-play-jt3h3n"]'),/组牌未支持/)
  await close()

  proof.removals={}
  for (const [id,expected] of [['G3',/参数不变/],['west-cs-2',/重选次数 · 0 → 1/],['D5',/有冲突/]]) {
    await click('.impact[data-g="'+id+'"]')
    proof.removals[id]=await text('#delta')
    assert.match(proof.removals[id],expected)
    await click('[data-act=remove]')
    if(id==='D5') assert.match(await text('#live'),/有冲突/)
    else assert.match(await text('#live'),/可试玩/)
    await click('#undo')
    assert.equal(await js('document.querySelectorAll(".entry").length'),3)
  }
  await click('[data-m="G3-mint"][data-priority="exclude"]')
  proof.excluded=await text('#out .deck-facts')
  assert.match(proof.excluded,/墨线/)
  assert.match(proof.excluded,/排除薄荷/)
  await click('#undo')
  await click('#next')
  proof.preview=await text('#modal .deck-facts')
  assert.match(proof.preview,/薄荷 · 5 单 · 高风阻 · 失误即结束/)
  assert.match(proof.preview,/近岸 3 \/ 跨岭 6/)
  await shot('B')
  await openStudio(example)
  await has('[data-do=check-deck]')
  proof.studio=await text('.preview .lead')
  await click('[data-do=check-deck]')
  await has('#player .zd-game')
  const near='#player [data-act=near]',far='#player [data-act=far]'
  proof.opening=await js(`({
    palette:${get('#player .zd-game')}.dataset.palette,
    hud:${get('#player .zd-hud')}.innerText,
    retry:${get('#player .zd-caption')}.innerText,
    near:${get(near)}.ariaLabel, far:${get(far)}.ariaLabel
  })`)
  assert.equal(proof.opening.palette,'mint')
  assert.match(proof.opening.hud,/投递 0\/5/)
  assert.match(proof.opening.retry,/失误即结束/)
  assert.match(proof.opening.near,/风力 3/)
  assert.match(proof.opening.far,/风力 6/)
  await click('#player [data-act=card1]')
  await click('#player [data-act=send]')
  await has('#player [data-act=pick1]')
  proof.delivery=await text('#player .zd-hud')
  assert.match(proof.delivery,/投递 1\/5/)
  await shot('delivered')
  console.log(width,'B 采用、排除、移除和出牌送达通过')

  await reset(noDeck)
  proof.negation=await text('#live')
  assert.match(proof.negation,/逐风航线/)
  await click('#next')
  await openStudio(noDeck)
  await has('.preview [data-do=play]')
  await click('.preview [data-do=play]')
  await waitFor('document.querySelector("#game-state")?.textContent==="试玩中"')
  proof.route=await text('.playing h1')
  assert.match(proof.route,/逐风航线/)

  for(const [id,packet,expected] of [
    ['joint',joint,/不能在同一局/],
    ['unsupported',unsupported,/无法兑现/],
    ['conflict',{text:'组牌，必须霓虹，不要霓虹。',picks:[]},/配色的要求冲突/]
  ]) {
    await reset(packet)
    await click('#next')
    proof[id]=await text('#out')
    assert.match(proof[id],expected)
    assert.equal(await js(get('#modal')+'.open'),false)
    assert.equal(await read(INTAKE),null)
    if(id==='unsupported') await shot(id)
  }

  await reset(split)
  await click('#next')
  assert.equal(await js('document.querySelectorAll("#modal [data-path]").length'),2)
  proof.split=await text('#modal .paths')
  assert.match(proof.split,/两次重试/)
  await shot('choice')
  await openStudio(split)
  await has('[data-do=choose-path][data-key=deck]')
  await has('[data-do=choose-path][data-key=route]')
  assert.equal(await js('!!document.querySelector("[data-do=check-deck],.preview [data-do=play]")'),false)
  const branch=phone?'route':'deck'
  await click('[data-do=choose-path][data-key='+branch+']')
  await has(phone?'.preview [data-do=play]':'[data-do=check-deck]')
  proof.chosenInStudio=branch
  proof.originalAfterChoice=await text('.preview .quote')
  assert.equal(proof.originalAfterChoice,split.text)
  assert.deepEqual(JSON.parse(await read(SOURCE)),split)
  console.log(width,'否定、同局、未支持、冲突、创作室二选一通过')
  return proof
}

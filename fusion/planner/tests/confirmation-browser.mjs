import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {SOURCE,INTAKE,adjust} from '../planner.mjs'

const archive=name=>JSON.parse(readFileSync(new URL('../../../docs/pm/'+name,import.meta.url),'utf8'))
const draw=archive('evidence/phase4c/draw.json')
const guided={text:'',picks:draw.guided.map(({id,momentId})=>({gameId:id,momentId,priority:'prefer'}))}
function original(source) {
  const file=archive('tools/review07-flow-'+source+'-v1.json')
  const picks=file.references.map(({gameId,momentId,priority})=>({gameId,momentId,priority}))
  assert.deepEqual(picks.map(p=>p.gameId),draw.all.map(g=>g.id))
  return {text:file.intent,picks}
}

export async function confirmationScenarios({width,screen,goto,click,js,waitFor,snap,set,read,oldDraft,draftKey}) {
  await screen(width,width===390?844:980)
  const cases=[
    ['must',original('desktop'),[1,1,1,0],/锁定舒缓.*改版.*明快/],
    ['prefer',original('phone'),[1,1,1,0],/舒缓.*仍可选明快/],
    ['guided',guided,[1,2,0,0],null],
    ['design',adjust(guided,'F2','F2-unsupported','prefer'),[1,2,0,1],null]
  ]
  const results=[]
  for(const [name,packet,expected,note] of cases) {
    await set(SOURCE,packet)
    await goto()
    await click('#next')
    await waitFor('!!document.querySelector("#modal .confirm-impact")')
    const measure=()=>js(`(()=>{
      const q=s=>document.querySelector('#modal '+s)
      const body=q('.modal-body'), summary=q('.confirm-impact'), send=q('[data-act=send]')
      const box=e=>{const r=e.getBoundingClientRect();return [r.top,r.bottom,r.width,r.height].map(Math.round)}
      return {
        counts:Array.from(summary.querySelectorAll('b'),e=>Number(e.textContent)),text:summary.innerText,
        send:box(send),summary:box(summary),body:box(body),disabled:send.disabled,
        scroll:body.scrollTop,overflow:[body,summary,send].some(e=>e.scrollWidth>e.clientWidth+1),
        buttonVisible:document.elementFromPoint(send.getBoundingClientRect().x+10,send.getBoundingClientRect().y+12)?.closest('button')===send
      }
    })()`)
    const first=await measure()
    assert.deepEqual(first.counts,expected)
    if(note) assert.match(first.text,note)
    else assert.doesNotMatch(first.text,/舒缓/)
    assert.equal(first.scroll,0)
    assert.ok(first.send[1]<=(width===390?844:980) && first.send[3]>=42 && first.buttonVisible)
    assert.ok(first.body[3]>=430 && first.body[1]<=first.summary[0] && first.summary[1]<=first.send[0])
    assert.equal(first.overflow,false)
    assert.equal(first.disabled,name==='design')
    await snap('review07-'+name+'-'+width)
    await js('document.querySelector("#modal .modal-body").scrollTop=10000')
    const last=await measure()
    assert.ok(last.scroll>0)
    assert.deepEqual(last.summary,first.summary)
    assert.deepEqual(last.send,first.send)
    assert.equal(last.buttonVisible,true)
    if(name==='design') {
      await click('#accept')
      assert.equal((await measure()).disabled,false)
    }
    await click('.modal-foot [data-act=close]')
    assert.equal(await read(INTAKE),null)
    assert.deepEqual(JSON.parse(await read(SOURCE)),packet)
    assert.deepEqual(await js(`JSON.parse(localStorage.getItem('${draftKey}'))`),oldDraft)
    results.push({name,packet,first,scrolled:last.scroll})
  }
  return {id:draw.id,humanEvidence:false,width,results}
}

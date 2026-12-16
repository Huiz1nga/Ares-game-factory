// A new deal from a plan, without using the fifteen editorial checkpoints.
// 88 unchanged starters and one explicitly simulated author answer path per blocked row.
// Every offered goal is executed through a real downloaded-page player. Do not select a
// second answer if the predeclared first option fails.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {actions,play} from '../relay20/browser-play.mjs'
import {choicesFor} from '../../../studio/highlights/portable/choice/index.mjs'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {plan,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {rehearsal} from '../../../studio/forge/decision-lab/session.mjs'
import {opts,digest} from '../../phase5/common.mjs'
import {virtualClock,factory} from '../../phase5c/playback.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const read=f=>JSON.parse(readFileSync(new URL('../../../docs/pm/evidence/round21/'+f,import.meta.url)))
const kit=batonKit(),frozen=read('matrices.json').matrices.fixed,home=resolve(process.argv[2]||'.local/p21/hands')
mkdirSync(home,{recursive:true})
const hash=s=>createHash('sha256').update(s).digest('hex')
const report={internal:true,humanEvidence:false,syntheticAnswers:true,contacted:0,errors:[],external:0,rows:[],
  use:'Fixed order. First visible response to every question for blocked rows only. Direct and tentative starters retain their default plan. Replay one witnessed path per distinct offer on every row. Keyboard events, controlled animation times, offline browser; goal labels and results from the visible HUD. No vote, no author approval, no uplift to reference coverage.'}
const write=()=>writeFileSync(join(home,'summary.json'),JSON.stringify(report,null,2)+'\n')
const browser=await chromium.launch({executablePath:process.env.GAME_CHROME,headless:true})
const page=await browser.newPage({offline:true,serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1250,height:850}})
page.on('request',q=>{if(/^https?:/.test(q.url()))report.external++})
page.on('pageerror',e=>report.errors.push(String(e).slice(0,120)))
await page.addInitScript(virtualClock)
page.setDefaultTimeout(7800)
try{
  for(const row of frozen.rows){
    const entry={n:row.n,cohort:row.ready?(row.supported?'direct':'tentative'):'answer',answer:[],offers:[]}
    report.rows.push(entry)
    try{
      let p=plan(row.ids,opts)
      if(!row.ready){
        const dialog=rehearsal(p)
        const picks=dialog.questions.map(q=>q.choices[0].key)
        let next
        for(const choice of picks){dialog.choose(choice);next=dialog.finish()}
        p=next.next;entry.answer=picks
      }else assert.equal(digest(p.config),row.config)
      assert.deepEqual(p.ids,row.ids)
      const recipe=compact(p),c=readRecipe(recipe).config
      entry.action=c.engine+'.'+c.pattern;entry.config=digest(c)
      const create=await factory(c),{fork,goals,data}=choicesFor(c)
      const turn=fork.pick(create,c,kit,data)
      const list=goals.list({create,c,kit,fork,turn,point:null,extra:data.extra})
      if(row.ready)assert.deepEqual(list.map(t=>t.key),row.issued)
      if(!list.length){entry.skipped='No proved question for this author answer.';continue}
      const tapes=[turn.tape[0].concat(turn.tape[1]),turn.tape[0].concat(turn.tape[2]),...goals.follow(create,c,fork)]
      for(const g of list){
        const file=row.n+'-'+g.key+'.html'
        const game=await makePortable(recipe,undefined,{ticket:g.ticket})
        const recovered=decodeReturn(game.html)
        assert(!recovered.point)
        assert.deepEqual(recovered.ticket,g.ticket)
        // The editor measures color temperature with Math.round. JSON writes
        // a negative zero as zero. Allow that encoding for this single field
        // and retain a visible row flag, but accept no other round-trip change.
        const expected=structuredClone(c)
        if(Object.is(expected.grade?.[6],-0)){expected.grade[6]=0;entry.jsonZero=true}
        assert.deepEqual(recovered.config,expected)
        assert.equal(digest(recovered.config),entry.config)
        const item={key:g.key,title:g.title,file:hash(game.html)}
        entry.offers.push(item)
        const scene0=create(c),judge=goals.judge(g)
        for(let t=1;t<=900;t++){
          scene0.step(1/60,fork.frame(0));const s=scene0.snapshot()
          assert.notEqual(judge.step(s,{}),'won')
          if(s.status!=='playing')break
        }
        item.idle=judge.read().result
        assert(!g.met(create(c).snapshot()))
        let schedule
        for(const tape of tapes){
          const probe=goals.judge(g),scene=create(c)
          for(const m of fork.unpack(tape)){
            const input=fork.frame(m)
            scene.step(1/60,input)
            const status=probe.step(scene.snapshot(),input)
            if(['miss','won'].includes(status))break
          }
          if(probe.read().result==='won'){
            item.reachedAt=probe.read().tick
            schedule=actions(c,{at:()=>create(c)},fork,tape,item.reachedAt+2)
            item.input=digest(schedule);break
          }
        }
        assert(schedule)
        const path=join(home,file)
        writeFileSync(path,game.html)
        await page.goto(pathToFileURL(path).href)
        await page.locator('#game [data-start]').waitFor()
        const result=await page.evaluate(play,schedule)
        item.actual=result.last.result;item.mark=result.last.note
        assert.equal(result.first.goal,g.key)
        assert.equal(result.first.result,'ready')
        assert.equal(result.last.result,'won',file+JSON.stringify(result))
        await page.evaluate(()=>document.querySelector('#game [data-invite=again]').click())
        assert.equal(await page.locator('#game .zc-invite').getAttribute('data-result'),'ready')
        item.retry=true
      }
    }catch(e){
      report.errors.push({row:row.n,action:entry.action,reason:e.message.slice(0,185)})
      if(report.errors.length<4)console.log(report.errors.at(-1))
    }
    if(row.n%20===0){write();console.log(row.n,'of 100',report.errors.length,'errors')}
  }
  report.tally=Object.fromEntries(['direct','tentative','answer'].map(k=>{
    const list=report.rows.filter(q=>q.cohort===k),qs=list.flatMap(r=>r.offers)
    return [k,{rows:list.length,withOffers:list.filter(t=>t.offers.length).length,goals:qs.length,
      completed:qs.filter(t=>t.actual==='won'&&t.retry).length,noInputWon:qs.filter(t=>t.idle==='won').length}]
  }))
  console.log(report.tally)
  assert.equal(report.rows.length,100);assert.equal(report.external,0);assert.equal(report.errors.length,0)
}finally{write();await browser.close()}

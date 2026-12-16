// Reproduce a handoff using input only. Nothing in this file is shipped in a game.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createScene as create} from '../../../production/forge/relay/index.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {choicesFor} from '../../../studio/highlights/portable/choice/index.mjs'
const kit=batonKit(),hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
const report={testOnly:true,humans:0,patterns:{},taps:{},failed:[],rows:[]}
for(const pattern of ['pulse','sweep','switch']){
  const state=report.patterns[pattern]={cases:0,fresh:0,resume:0,invalidRejected:0,neutralWon:0,changed:0}
  for(const seed of [42,397,3118,4115,2180,52,11,8451,204])for(const difficulty of ['normal','easy','hard'])for(const feel of ['flow','snap','weight']){
    const c={engine:'relay',pattern,seed,world:['ink','dusk','neon','alpine'][seed%4],difficulty,feel,target:({snap:3,weight:5,flow:7})[feel]}
    state.cases++
    const {fork,goals,data}=choicesFor(c)
    const log={...c}
    report.rows.push(log)
    try{
      let point=null
      for(const phase of ['fresh','resume']){
        const turn=fork.pick(create,c,kit,data,point)
        assert(turn&&turn.here===!!point)
        assert.deepEqual(turn.point,point)
        const book=goals.list({create,c,kit,fork,turn,point})
        assert.deepEqual(book.map(g=>g.key),['next'])
        const g=book[0],cut=turn.initial
        assert.equal(g.ticket.from,point?.end||'start')
        assert.deepEqual(goals.clean(g.ticket,kit,c,point),g.ticket)
        assert.equal(goals.clean({...g.ticket,answer:1},kit,c,point),null)
        const bad={...g.ticket,code:'unrelated'}
        assert.equal(goals.clean(bad,kit,c,point),null)
        if(!point)assert.equal(cut.score,0)
        assert.equal(turn.d.end-turn.d.from,1)
        assert.deepEqual(turn.impact.changed,['进度'])
        const won=turn.pair.findIndex(s=>s.score===cut.score+1)
        assert(won>=0)
        assert.equal(turn.pair[1-won].score,cut.score)
        const j=goals.judge(g),scene=turn.at(),frames=fork.unpack(turn.tape[won+1]),idle=turn.at()
        let after=-1,when=-1,lastPress=-1,early=false,lead
        for(const [k,m] of frames.entries()){
          const input=fork.frame(m)
          if(m===16)lastPress=k+1
          scene.step(1/60,input)
          const s=scene.snapshot(),result=j.step(s,input)
          if(s.score>cut.score&&after<0)after=k+1
          if(result==='won'&&when<0)when=k+1
          if(s.pending&&result==='won')early=true
          if(!point&&!lead&&!s.move&&!s.transfer&&!s.pending&&s.phase==='play'&&(
            pattern==='pulse'?s.streak===1:
              pattern==='switch'?s.canPass:s.actors[s.leader].col===s.plates[s.leader]))
            lead=fork.pack(frames.slice(0,k+1))
          idle.step(1/60,fork.frame(0))
          if(g.met(idle.snapshot()))state.neutralWon++
        }
        assert.equal(state.neutralWon,0)
        assert.deepEqual(scene.snapshot(),turn.pair[won])
        assert(after>0&&when===after&&!early)
        if(pattern==='pulse'){
          const lag=after-lastPress
          assert.equal(lag,cut.windup)
          report.taps[lag]=(report.taps[lag]||0)+1
        }
        const second=fork.roll(turn.at(),turn.tape[2-won])
        assert.deepEqual(second.snapshot(),turn.pair[1-won])
        assert(!g.met(second.snapshot()))
        assert.deepEqual(turn.at().snapshot(),cut)
        log[phase]={when,winning:won,from:g.ticket.from,hash:hash(turn.tape)}
        state[phase]++;state.changed++
        if(phase==='fresh'){
          point=kit.seal(create,c,lead)
          assert(point)
          assert.equal(fork.pick(create,c,kit,data,{...point,end:'bad'}),null)
          assert.equal(fork.pick(create,{...c,seed:c.seed+1},kit,data,point),null)
          state.invalidRejected+=2
        }
      }
    }catch(e){report.failed.push({pattern,seed,feel,difficulty,why:e.message.slice(0,95),where:e.stack.split('pairs.mjs:').pop().slice(0,8)})}
  }
}
console.log(report.patterns,report.taps,report.failed.length,report.failed.slice(0,2))
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n')
assert.equal(report.failed.length,0)
assert.equal(report.rows.length,243)

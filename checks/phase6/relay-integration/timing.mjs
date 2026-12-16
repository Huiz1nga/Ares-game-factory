import {winScript} from './replay.mjs'
import {screenScript,replayScreen} from './display.mjs'
import {pack,patterns} from '../../../production/forge/relay/tests/replay.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const report={Hz:60,failures:[],modes:{}}
// 帧制差异单独测最高目标。逻辑步带误投到显示帧后额外放空九秒，避免截断尾部。
for(const pattern of patterns){
  const modes=report.modes[pattern]={}
  for(const tempo of ['standard','steady','quick','relaxed','watch','think','strike']){
    const v=modes[tempo]={total:0,screenWon:0,rawWon:0,rawFailures:[]}
    for(const seed of [1,2,5000,9999])for(const feel of ['snap','flow','weight'])for(const difficulty of ['easy','normal','hard']){
      const c={engine:'relay',pattern,world:'ink',seed,feel,difficulty,tempo,target:7}
      v.total++
      try{
        const keys=winScript(c),tape=screenScript(c)
        const raw=replayScreen(c,keys,540)
        if(raw.status==='won')v.rawWon++
        else v.rawFailures.push({seed,feel,difficulty,score:raw.score,status:raw.status})
        if(['standard','steady'].includes(tempo))assert.deepEqual(tape.map(pack),keys.map(pack))
        const end=replayScreen(c,tape)
        assert.equal(end.status,'won')
        assert.equal(end.score,7)
        v.screenWon++
      }catch(e){report.failures.push({c,reason:e.message.slice(0,160)})}
    }
    console.log(pattern,tempo,v.screenWon+'/'+v.total,'raw',v.rawWon+'/'+v.total)
  }
}
const file=new URL('timing.json',import.meta.url)
if(process.argv.includes('--record'))writeFileSync(file,JSON.stringify(report,null,1)+'\n',{flag:'wx'})
if(!process.argv.includes('--dry'))assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),report)
console.log('failed',report.failures.length,report.failures.slice(0,3))
assert.equal(report.failures.length,0)

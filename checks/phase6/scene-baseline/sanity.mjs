import assert from 'node:assert/strict'
import {join} from 'node:path'
import {existsSync,writeFileSync} from 'node:fs'
import {bytes,dir,local,sha} from './sources.mjs'
import {instrument} from './browser.mjs'
import {program,browser,measurement} from './headless.mjs'
import {captureState} from './motion.mjs'

// If every fixed frame set was cut short, test the unchanged H function separately on the first
// available screen sample. Never replace ended frames. A measurable disagreement is never retried.
export async function checkScreen(side,engine,geo,spec,original){
  if(original.calibrated)return false
  if(original.rows.some(r=>r.style==='deepGrade'&&r.clock==='fixed'&&r.world==='alpine'&&!r.error))return false
  const q=original.rows.find(r=>r.clock==='screen'&&r.locked&&r.stable&&!r.error)
  if(!q)return false
  const result=await browser(program(side,engine)+geo+'\n'+instrument.toString()+
    '\nconst e='+JSON.stringify(engine)+',s='+JSON.stringify(spec)+',sample='+JSON.stringify(q)+';\n'+
    'const {actions,config,wrap}=instrument(env,s,e);const tape=actions(sample.pattern,sample.world).screen;'+
    'const input=[sample.world,sample.to].map(w=>config(sample.pattern,w,sample.style));'+
    'return measure({[e]:c=>wrap(c,sample.style,tape)},[input],[],s.frames)[0]')
  assert.deepEqual(result.structural.distance,q.structure)
  assert.deepEqual(result.pixels.distance,q.edges)
  assert.equal(result.geometryEffect,q.geometry)
  assert.equal(result.stable,q.stable)
  return true
}

export async function calibrate(side,engine,geo,spec,key,original){
  const base=dir(join(local,'verification'))
  const token=sha([key,captureState.toString(),checkScreen.toString(),calibrate.toString()].join('\n'))
  const path=join(base,token+'.json')
  if(existsSync(path)){
    const cache=JSON.parse(bytes(path))
    assert.equal(sha(JSON.stringify(cache.result)),cache.integrity)
    return cache.result
  }
  let result=original
  if(!original.calibrated&&await checkScreen(side,engine,geo,spec,original)){
    result={...result,calibrated:true,screenCalibration:true}
  }
  if(result.rows.some(r=>!r.error&&!r.stateOK)&&result.actions.some(a=>!a.matches)){
    const hasMode=await browser(program(side,engine)+'\nreturn Object.hasOwn(env.factory('+JSON.stringify({
      ...spec.config,engine,world:spec.worlds[0],pattern:spec.patterns[0]})+').snapshot(),"mode")')
    if(hasMode){
      // The shell overwrites the mode field. Read the actual scene in a second isolated run.
      // Require identical geometry, identical action events and matched full snapshot after correction.
      const rerun=await browser(captureState(measurement(side,engine,geo,spec.patterns,spec)))
      const visuals=x=>x.rows.map(({stateOK,...rest})=>rest)
      const events=x=>x.actions.map(({matches,reset,...rest})=>rest)
      assert.deepEqual(visuals(result),visuals(rerun))
      assert.deepEqual(events(result),events(rerun))
      assert.ok(rerun.actions.every(a=>a.matches&&a.reset))
      assert.ok(rerun.rows.every(r=>r.error||r.stateOK))
      result={...result,rows:rerun.rows,actions:rerun.actions,shellModeCollision:true}
    }
  }
  if(result!==original)writeFileSync(path,JSON.stringify({result,integrity:sha(JSON.stringify(result))}),{flag:'wx'})
  return result
}


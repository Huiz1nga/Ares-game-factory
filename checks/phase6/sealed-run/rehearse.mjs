import {join} from 'node:path'
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {writeFileSync,existsSync,readdirSync} from 'node:fs'
import {fresh,discard,syntheticFiles} from './practice.mjs'
import {here,regular} from './paths.mjs'
import {receipt} from './pins.mjs'
import {conduct} from './ledger.mjs'
import {sha} from './common.mjs'
import {modes} from './register.mjs'
assert.equal(process.argv.length,2)
const work=fresh()
function preserve(name,value){
  const body=JSON.stringify(value,null,2)+'\n',hash=sha(body),path=join(here,name+'-'+hash.slice(0,16)+'.json')
  if(!existsSync(path))writeFileSync(path,body,{flag:'wx'})
  assert.equal(sha(regular(path)),hash)
  return hash
}
try{
  const pins=receipt(),fixture=syntheticFiles(work,pins)
  const ctx=fixture.verify()
  const start=performance.now()
  const out=await conduct(ctx,'assess',{})
  const ms=Math.round(performance.now()-start)
  const again=await conduct(ctx,'report',{})
  assert.deepEqual(again,out)
  assert.ok(!readdirSync(work).some(f=>f.startsWith('profile-')))
  const h=preserve('rehearsal',out.result)
  console.log(JSON.stringify({syntheticOnly:true,n:3,branches:9,elapsedMs:ms,hash:h,receipt:preserve('pins',pins),
    summary:modes.map(k=>{const m=out.result.totals[k],f=m.flags
      return {mode:k,errors:f.technicalError.yes,short:f.trial.yes,legacy:f.legacy.yes,strict:f.strict.yes,
        gain:f.progress.yes,long:f.longVerified.yes,longGain:f.longGain.yes,longWin:f.longWin.yes}})},null,2))
  for(const k of modes){
    const t=out.result.totals[k]
    assert.equal(t.flags.technicalError.yes,0)
    assert.equal(t.flags.longVerified.yes,3)
    assert.equal(t.flags.trial.yes,3)
  }
}finally{discard(work)}

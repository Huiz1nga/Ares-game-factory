import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {confirmRuntime} from './runtime-proof.mjs'
import {validateGate} from './pin.mjs'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('cloud checks reject changed gameplay, adapters and missing evidence',async()=>{
  const baseline=JSON.parse(await readFile(new URL('./runtime-baseline.json',import.meta.url),'utf8'))
  confirmRuntime(baseline,baseline.inputs)
  for(const key of ['files','players']){
    const changed=structuredClone(baseline.inputs)
    changed[key][Object.keys(changed[key])[0]]='0'.repeat(64)
    assert.throws(()=>confirmRuntime(baseline,changed))
  }
  const missing=structuredClone(baseline)
  missing.runtime.modes.pop()
  assert.throws(()=>confirmRuntime(missing,baseline.inputs))
})
test('a cloud equivalence report never grants downstream submission',()=>{
  const dir=mkdtempSync(join(tmpdir(),'ares-report-'))
  try {
    const path=join(dir,'check.json'),target='a'.repeat(40)
    writeFileSync(path,JSON.stringify({format:'ares-parabox-cross-check-v1',
      sourceSha:target,clean:true,passed:true,schemaBlob:target,
      games:['alpine-line','echo-crash','golden-field'].map(gameId=>({gameId,sha256:'b'.repeat(64),passed:true}))}))
    assert.throws(()=>validateGate(path,target,dir),/does not satisfy/)
  }finally{rmSync(dir,{recursive:true,force:true})}
})

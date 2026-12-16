// Deliberate hard exit in a PRACTICE process after reservation, before the second settlement.
import {join} from 'node:path'
import {here} from './paths.mjs'
import {small,syntheticSilence} from './practice.mjs'
import {conduct} from './ledger.mjs'
import assert from 'node:assert/strict'
const name=process.argv[2]
assert.match(name,/^practice-[a-z0-9]{6}$/i)
const ctx=small(join(here,name))
let sent=0
await conduct(ctx,'assess',{dispatch:()=>{
  if(++sent===2)process.exit(79)
  return syntheticSilence()
}})
throw Error('expected interruption')

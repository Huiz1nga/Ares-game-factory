import test from 'node:test'
import assert from 'node:assert/strict'
import {contacts} from './contacts.mjs'
import {playLimits} from './limits.mjs'
import {checkControls} from './controls.mjs'
test('releasing one touch must leave the other contact down',async()=>{
 const sent=[],f=contacts({send:async(name,args)=>sent.push(args)})
 await f.down('move',23,25);await f.down('jump',76,25)
 await f.up('jump');assert.equal(f.size,1)
 assert.deepEqual(sent[2],{type:'touchEnd',touchPoints:[sent[1].touchPoints[1]]})
 await assert.rejects(f.up('jump'))
 await f.down('jump',76,25)
 await f.up('move');assert.equal(f.size,1)
 assert.equal(sent[4].touchPoints[0].id,sent[0].touchPoints[0].id)
 await f.up('jump')
 assert.deepEqual(sent.at(-1),{type:'touchEnd',touchPoints:[]})
 assert.equal(f.size,0)
})
test('standard viewport, finite actions, visible control crops',()=>{
 const cfg={inputs:'! test=jump 270 !',expect:'win',stages:['ready','win']}
 const ok={geometry:true,reject:['miss','reset'],desktop:cfg,phone:cfg}
 playLimits(ok)
 for(const wrong of [{size:{width:1600,height:768}},{inputs:'! test=jump 1234567890 !'},{inputs:'! 260,370:999999 !'},{stages:['ready']},{expect:'(wow+)*'}])
   assert.throws(()=>playLimits({...ok,phone:{...cfg,...wrong}}))
 const clipped={control:'buy',crop:131,text:73}
 const sample=[{controls:{clipped:[]}},{controls:{clipped:[clipped]}}]
 assert.deepEqual(checkControls(sample),[{frame:1,...clipped}])
})

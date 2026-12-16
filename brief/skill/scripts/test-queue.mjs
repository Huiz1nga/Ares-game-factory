import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {setTimeout as wait} from 'node:timers/promises'
import {inQueue} from './play.mjs'
const folder=()=>fs.mkdtempSync(path.join(os.tmpdir(),'zc-queue-'))
test('three visitors enter in order, with no overlap even after a failure',async()=>{
 const dir=folder(),lock=path.join(dir,'test.lock'),arrivals=[]
 let active=false
 const task=n=>inQueue(lock,async()=>{
   assert(!active)
   active=true;arrivals.push(n)
   await wait(n===1?120:10)
   active=false
   if(n===2)throw Error('test failure')
 },4000)
 try{
   const first=task(1)
   await wait(12)
   const second=assert.rejects(task(2),/test failure/)
   await wait(16)
   const third=task(3)
   await Promise.all([first,second,third])
   assert.deepEqual(arrivals,[1,2,3])
   assert(!fs.existsSync(lock))
   assert.deepEqual(fs.readdirSync(lock+'.zc-queue'),[])
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
test('a foreign lock is preserved on timeout and after ownership changes',async()=>{
 const dir=folder(),lock=path.join(dir,'test.lock')
 try{
  fs.writeFileSync(lock,'other')
  await assert.rejects(inQueue(lock,()=>assert.fail('unexpected entry'),5),/browser busy/)
  assert.equal(fs.readFileSync(lock,'utf8'),'other')
  fs.unlinkSync(lock)
  await inQueue(lock,()=>fs.writeFileSync(lock,'new'))
  assert.equal(fs.readFileSync(lock,'utf8'),'new')
  assert.deepEqual(fs.readdirSync(lock+'.zc-queue'),[])
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})

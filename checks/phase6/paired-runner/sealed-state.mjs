// In-memory exercise of a fail-closed single-dispatch state machine. There is no disk ledger,
// durable resume, private sample or production dispatcher in the public rehearsal.
import assert from 'node:assert/strict'
import {modes,patterns,worlds,registry} from '../paired-protocol/register.mjs'
import {canon} from './closure.mjs'
const labels=['reserved','completed','invalid','interrupted','notDispatched']
export class SingleDispatch{
  #n; #slots; #tickets=new WeakMap(); #stopped=false
  constructor(n){
    assert.ok(Number.isSafeInteger(n)&&n>0&&n<=1000)
    this.#n=n
    this.#slots=new Uint8Array(n*3)
  }
  claim(row,mode){
    assert.ok(!this.#stopped)
    assert.ok(Number.isSafeInteger(row)&&row>=0&&row<this.#n&&modes.includes(mode))
    const i=row*3+modes.indexOf(mode)
    assert.equal(this.#slots[i],0,'already reserved')
    this.#slots[i]=1
    const key=Object.freeze({});this.#tickets.set(key,i)
    return key
  }
  settle(key,reason='completed'){
    const i=this.#tickets.get(key)
    assert.ok(!this.#stopped&&this.#slots[i]===1&&['completed','invalid','interrupted'].includes(reason))
    this.#tickets.delete(key);this.#slots[i]=labels.indexOf(reason)+1
  }
  finish(abort=false){
    assert.ok(!this.#stopped)
    if(!abort)assert.ok(!this.#slots.includes(0)&&!this.#slots.includes(1),'incomplete')
    this.#stopped=true
    const stats={scheduled:this.#slots.length,completed:0,invalid:0,interrupted:0,notDispatched:0}
    for(const code of this.#slots)stats[code===0?'notDispatched':code===1?'interrupted':labels[code-1]]++
    return stats
  }
}
export function checkConfig(c){
  assert.ok(c&&Object.getPrototypeOf(c)===Object.prototype)
  const fields=['engine','world','feel','pattern','difficulty','seed','target','tempo','look','grade']
  assert.ok(Object.keys(c).every(k=>fields.includes(k)&&c[k]!==undefined))
  assert.ok(Object.hasOwn(registry,c.engine)&&patterns.includes(c.pattern)&&worlds.includes(c.world))
  assert.ok(['flow','snap','weight'].includes(c.feel)&&c.target===5&&c.difficulty==='normal'&&[42,271].includes(c.seed))
  if('look' in c)assert.match(c.look,/^[A-Za-z0-9-]{1,32}$/)
  if('tempo' in c)assert.ok(['steady','relaxed','think','strike','quick','watch'].includes(c.tempo))
  if('grade' in c){
    assert.ok(Array.isArray(c.grade)&&c.grade.length===7)
    for(const v of c.grade.slice(0,3))assert.match(v,/^#[a-fA-F0-9]{6}$/)
    for(const v of c.grade.slice(3))assert.ok(Number.isFinite(v)&&!Object.is(v,-0))
  }
  return c
}
// Not used for the reported run. Equality requires all resolved fields, environment,
// immutable source and exact input protocol; results of planning are never shared.
export function equivalent(a,b){
  checkConfig(a.config);checkConfig(b.config)
  const required=['closure','method','browser','clock','policy']
  return required.every(k=>typeof a[k]==='string'&&a[k].length&&a[k]===b[k])&&
    canon(a.config)===canon(b.config)&&JSON.stringify(a.config)===JSON.stringify(b.config)
}

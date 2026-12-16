import assert from 'node:assert/strict'
import {join} from 'node:path'
import {here} from './offline.mjs'
import {router,matrices} from './assembly.mjs'
import {fixtures,modes} from './register.mjs'
import {first} from './paired.mjs'
const permits=process.permission
assert.ok(permits)
assert.ok(!permits.has('fs.read',join(here,'not-an-allowed-example')))
for(const scope of ['fs.write','child','worker','addons','wasi'])assert.ok(!permits.has(scope))
const isolated=router(),config=fixtures()[0]
let n=0
for(const matrix of matrices){
  const {api,ids}=isolated.setup(config,matrix)
  for(const mode of modes){
    const result=first(api,ids,mode,mode!=='original',true)
    if(mode==='lockPlay')assert.equal(result.order[0],0)
    n++
  }
}
console.log(JSON.stringify({syntheticOnly:true,plans:n,readAllowlist:7,write:false,worker:false,child:false}))


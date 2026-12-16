// Two invented scene modules, plus one isolated exception. No new product or real draw imported.
import {load,stage,files,record,fake,scratch} from './setup.mjs'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {join,resolve,basename,dirname} from 'node:path'
import {mkdtempSync,realpathSync,rmSync} from 'node:fs'
const {digest}=await load('paths')
const {pilot}=await load('lane')
const {evaluate}=await load('pipeline')
const {journal,mac}=await load('privacy')
const {productGraph,engines}=await load('bundle')
const pseudocode=kind=>'export function createScene(c){let n=0,flag=false;return {'+
  'step(dt,k){if(k.left||k.right)n++;if(k.action)flag=true},draw(){},reset(){n=0;flag=false},'+
  'snapshot(){return {score:0,target:c.target,status:"playing",hint:"synthetic",n,flag,kind:"'+kind+'"}}}}'
function bundle(name,injectException){
  const dir=join(scratch,name)
  stage(dir)
  const extra={...fake(dir,'dispatch',pseudocode('dispatch')),...fake(dir,'deduce',
    injectException?'export function createScene(){throw Error("synthetic failure")}':pseudocode('deduce'))}
  const discovered=engines(productGraph(dir))
  assert(discovered.includes('dispatch')&&discovered.includes('deduce'))
  assert.equal(discovered.length,23)
  return {dir,files:{...files,...extra}}
}
const H=bundle('compatible',false),next=bundle('isolated',true)
await pilot(H);await pilot(next)
const logDir=mkdtempSync(join(scratch,'mock-')),key=randomBytes(32),scope=digest('extra-hypothetical-pair-only')
try{
  const cases=['drive','dispatch','merge','deduce','logic'].map((engine,i)=>({token:mac(key,['synthetic',i]),request:{
    op:'invented',config:{engine,pattern:'sweep',world:'ink',feel:'snap',tempo:'watch'}}}))
  const controls={cases,H,next,bad:new Set(),key,scope,synthetic:true,log:journal(logDir,key,scope)}
  const result=await evaluate(controls)
  const restored=await evaluate(controls)
  assert.deepEqual(restored,result)
  for(const [side,value] of [['H',result.H],['next',result.next]]){
    assert.equal(value.n,5)
    assert.equal(value.display.unregistered,2)
    assert.equal(value.unknown,2)
    for(const k of ['dispatch','deduce']){
      const item=value.engines[k]
      assert.equal(item.n,1);assert.equal(item.unknown,1)
      assert.equal(item.error,Number(k==='deduce'&&side==='next'))
      for(const m of ['win','replayed','displayGeometry','hJoint','hCappedPass','strict','strictStrong'])assert.equal(item[m],0)
    }
  }
  assert.equal(result.H.diagnostic.interfaceReplay,2)
  assert.equal(result.next.diagnostic.interfaceReplay,1)
  const neighbors=['drive','merge','logic']
  for(const k of neighbors){
    assert.deepEqual(result.H.engines[k],result.next.engines[k])
    assert.equal(result.next.engines[k].error,0)
    assert.equal(result.next.engines[k].unknown,0)
    assert.equal(result.next.engines[k].win,1)
  }
  const project=side=>({n:side.n,ready:side.ready,bound:side.bound,unsupported:side.unknown,
    interfaceOnlyReplay:side.diagnostic.interfaceReplay,errors:side.error,
    dispatch:side.engines.dispatch,deduce:side.engines.deduce})
  const out={syntheticOnly:true,detectedEngines:23,sameFiveSlots:true,closedAndRestored:true,
    clean:project(result.H),deduceThrows:project(result.next),unchangedKnownNeighbors:neighbors.length,
    officialScores:null,realProductTested:false}
  record('compat.json',out)
  console.log({ready:out.clean.ready,bound:out.clean.bound,unregistered:out.clean.unsupported,cleanErrors:out.clean.errors,
    isolatedErrors:out.deduceThrows.errors,knownOthersUnchanged:out.unchangedKnownNeighbors,deterministic:true})
}finally{
  key.fill(0)
  if(realpathSync(logDir)===resolve(logDir)&&dirname(logDir)===scratch&&/^mock-[a-z0-9]+$/i.test(basename(logDir)))
    rmSync(logDir,{recursive:true,maxRetries:4,retryDelay:250})
}

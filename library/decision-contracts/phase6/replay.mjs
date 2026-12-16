// 只读既存按键带，不运行任一选路策略。
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {playKeys} from '../probe.mjs'
import {getJSON,load,catalogKeys,fingerprint} from './run.mjs'
import {sha} from './history.mjs'
export async function replayStored(key){
  const summary=getJSON('summary.json')
  assert.equal(sha(load('keys.json')),summary.keysSHA256)
  const data=getJSON('keys.json')
  assert.equal(data.format,'decision-keys/1')
  assert.equal(data.dt,1/60)
  assert.deepEqual(data.base,getJSON('evidence.json').base)
  assert.deepEqual(data.traces.map(t=>t.key).sort(),catalogKeys())
  const cases=key===undefined?data.traces:data.traces.filter(t=>t.key===key)
  assert.equal(cases.length,key===undefined?75:1,'回放分支不存在')
  let frames=0
  for(const pair of cases){
    const [engine,pattern]=pair.key.split('.')
    for(const label of ['A','B']){
      const {runs,frames:n,finalSHA256}=pair[label]
      assert.equal(runs.reduce((m,x)=>m+x[1],0),n)
      const end=await playKeys(engine,pattern,runs,data.base)
      assert.equal(fingerprint(end),finalSHA256,pair.key+' '+label+' 末帧不一致')
      frames+=n
    }
  }
  if(!key)assert.equal(frames,summary.frames)
  return {pairs:cases.length,tracks:cases.length*2,frames}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(await replayStored(process.argv[2]))

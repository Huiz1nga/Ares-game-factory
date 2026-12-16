// 合成演练入口，文件只落到本测试目录。相同内容复用，旧文件绝不覆盖。
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createVersion,editVersion,restoreVersion,exportStandalone} from '../delivery.mjs'
import {examples,refusals} from './delivery-cases.mjs'

const directory=new URL('./deliveries/',import.meta.url)
export function makeExamples() {
  mkdirSync(directory,{recursive:true})
  const files=[]
  for(const {name,draft,patch,initial} of examples) {
    const base=createVersion(draft)
    assert.deepEqual(base.params,initial)
    const edit=editVersion(base,patch)
    const restored=restoreVersion(JSON.parse(JSON.stringify(edit)))
    for(const version of [base,edit,restored]) {
      const {html,...file}=exportStandalone(version)
      const url=new URL(file.filename,directory)
      try {writeFileSync(url,html,{encoding:'utf8',flag:'wx'})}
      catch(error) {if(error.code!=='EEXIST')throw error}
      assert.equal(readFileSync(url,'utf8'),html,'同名交付文件内容不一致')
      files.push({name,version,file,url:url.href})
    }
  }
  const rejected=refusals.map(([expected,draft])=>{
    const result=createVersion(draft)
    assert.equal(result.status,expected)
    assert.throws(()=>exportStandalone(result))
    return result.status
  })
  return {files,rejected}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const {files,rejected}=makeExamples()
  const report=files.map(({name,version:v,file})=>({
    name,...file,changes:v.changes,params:v.params,digest:v.digest,
    actions:v.proof.win.actions,coins:v.proof.win.state.coins,fuel:v.proof.win.state.fuel,
    losses:v.proof.losses.map(l=>l.state.reason)
  }))
  console.log(JSON.stringify({synthetic:true,report,rejected},null,2))
}

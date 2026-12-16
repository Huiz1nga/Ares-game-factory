import {sample,sha,engines} from './recipes.mjs'
import {makePortable} from '../../../../highlights/portable/index.mjs'
import {portableEditor} from '../../../../highlights/portable/editor.mjs'
import {writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const results={}
const deps={}
for(const name of ['highlights/portable/index','highlights/portable/editor','forge/all','forge/embed','forge/runtime','forge/finish']){
  deps[name]=sha(await readFile(new URL('../../../../'+name+'.mjs',import.meta.url)))
}
for(const engine of engines){
  if(engine==='quest')continue
  const page=await makePortable(sample(engine))
  assert.doesNotMatch(page.html,/withQuestArt|data-composition|data-backdrop|waterwheel/)
  results[engine]={hash:sha(page.html),size:Buffer.byteLength(page.html),file:page.filename}
}
const evidence={editorFunction:sha(portableEditor.toString()),deps,results}
const base=new URL('evidence/before.json',import.meta.url)
const path=process.argv[2]
if(path==='before')await writeFile(base,JSON.stringify(evidence,null,2),{flag:'wx'})
else{
  const was=JSON.parse(await readFile(base,'utf8'))
  const changed=Object.keys(results).filter(key=>results[key].hash!==was.results[key]?.hash)
  console.log({changed})
  if(path&&/^[a-z0-9-]+$/.test(path))await writeFile(new URL('evidence/'+path+'.json',import.meta.url),JSON.stringify({...evidence,changed},null,2),{flag:'wx'})
  assert.deepEqual(results,was.results)
  assert.equal(evidence.editorFunction,was.editorFunction)
}
console.log('Engines other than quest',Object.keys(results).length,'editor',evidence.editorFunction)

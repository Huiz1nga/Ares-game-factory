// Build a separate, file://-playable comparison. Source files are read only.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const get=path=>readFile(new URL(path,import.meta.url),'utf8')
const inputs={}
async function module(path,exports,name){
  let source=await get(path)
  inputs[name]=createHash('sha256').update(source).digest('hex')
  assert.doesNotMatch(source,/^import /m)
  if(name==='finish'){
    const hook='const vista=placesFor(core,layered)'
    assert.equal(source.split(hook).length,2)
    source=source.replace('function decorate(create,layered=true)','function decorate(create,layered=true,scenery=null)')
      .replace(hook,'const vista=scenery || placesFor(core,layered)')
  }
  return '(()=>{\n'+source.replace(/^export function /gm,'function ')+'\nreturn {'+exports+'}\n})()'
}
const quest=await module('../../../../production/forge/quest/index.mjs','createScene','quest')
const story=await module('../../../../production/forge/story/index.mjs','createScene','story')
const finish=await module('../../finish.mjs','decorate','finish')
const runtime=await module('../../runtime.mjs','mountPlayer','runtime')
const pick=await module('../index.mjs','selectScene','candidate')
const js='const games={quest:'+quest+'.createScene,story:'+story+'.createScene}\nconst {decorate}='+finish+
  '\nconst {selectScene}='+pick+'\nconst {mountPlayer}='+runtime+'\nconst inputs='+JSON.stringify(inputs)+'\n'
const awaited=await get('../../player.css')
const html=(await get('play.html')).replace('/*STYLE*/',()=>awaited).replace('/*MODULES*/',()=>js.replace(/<\/script/gi,'<\\/script'))
const dst=process.argv.includes('--recheck')?'../evidence/repeat.html':'../index.html'
await writeFile(new URL(dst,import.meta.url),html)
console.log(dst,inputs)

// A single ES module is required by standalone exports and the independent offline evaluator.
// Regenerate only the sourced tail. The source and public bundle must agree byte for byte.
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root=new URL('../../studio/forge/',import.meta.url)
const path=new URL('finish.mjs',root)
const read=async url=>(await readFile(url,'utf8')).replaceAll('\r\n','\n')
const old=await read(path)
const mark='// Embedded from vista/index.mjs. Refresh with node checks/phase5c/compile-visual.mjs --write.'
assert.equal(old.split(mark).length,2)
const chunks=[]
for(const [source,exported] of [['vista/index.mjs','vistaFor'],['landmarks/index.mjs','worldLayer'],['places.mjs','placesFor'],['visibility.mjs','protect']]){
  const file=await read(new URL(source,root))
  assert.equal(file.match(/^export /gm)?.length,1)
  assert.ok(file.includes('export function '+exported))
  chunks.push(file.replace(/^import [^\n]*\n/gm,'').replace('export function '+exported,'function '+exported).trimEnd())
}
const plus=await read(new URL('landmarks-plus/index.mjs',root))
assert.equal(plus.match(/^export /gm)?.length,2)
assert.ok(plus.includes('export function worldLayer'))
// Keep private helpers of this independent art layer in its own closure.
chunks.push('const secondary=(()=>{\n'+plus.replaceAll('export function ','function ')+'\nreturn worldLayer\n})()')
const distant=await read(new URL('horizons/index.mjs',root))
assert.equal(distant.match(/^export /gm)?.length,1)
assert.ok(distant.includes('export function worldLayer'))
chunks.push('const horizon=(()=>{\n'+distant.replace('export function worldLayer','function worldLayer')+'\nreturn worldLayer\n})()')
const next=old.split(mark)[0].trimEnd()+'\n\n'+mark+'\n'+chunks.join('\n\n')+'\n'
if(process.argv.includes('--write'))await writeFile(path,next)
else assert.ok(old===next,'Regenerate the self-contained visual layer.')
console.log('Visual module bound to audited source',Buffer.byteLength(next),'bytes')

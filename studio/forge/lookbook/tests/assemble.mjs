// Build a portable preview from the public source files only.
// The production renderer and player on disk are never edited.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const base=new URL('../',import.meta.url)
const read=path=>readFile(new URL(path,base),'utf8')
const sources={}
async function get(file){
  const source=await read(file)
  sources[file]=createHash('sha256').update(source).digest('hex')
  return source
}
async function wrap(file,names,adapt=raw=>raw){
  const raw=await get(file)
  assert.doesNotMatch(raw,/^import\s/m)
  return '(()=>{\n'+adapt(raw).replace(/^export function /gm,'function ')+'\nreturn {'+names+'}\n})()'
}
function addBackdrop(source){
  const hook='const vista=placesFor(core,layered)'
  const api='function decorate(create,layered=true)'
  for(const exact of [hook,api])assert.equal(source.split(exact).length,2,'Review the renderer before rebundling')
  return source.replace(api,'function decorate(create,layered=true,backdrop=null)')
    .replace(hook,'const vista=backdrop||placesFor(core,layered)')
}
const engines=[]
for(const engine of ['expedition','collect','story','quest']){
  engines.push(engine+':'+await wrap('../../../production/forge/'+engine+'/index.mjs','createScene')+'.createScene')
}
const code=[
  'const games={'+engines.join(',')+'}',
  'const {mountPlayer}='+await wrap('../runtime.mjs','mountPlayer'),
  'const {decorate}='+await wrap('../finish.mjs','decorate',addBackdrop),
  'const {sceneCraft}='+await wrap('../scene-craft/index.mjs','sceneCraft'),
  'const {createSignalAid}='+await wrap('../legibility/index.mjs','createSignalAid'),
  'const {createGestures}='+await wrap('../gestures/index.mjs','createGestures'),
  'const dive='+await wrap('../../../production/forge/expedition/adapter.mjs','createGestures',s=>s.split('export function controlScheme')[0])+'.createGestures',
  'const {createPair}='+await wrap('pair.mjs','createPair'),
  await get('review.mjs')
].join('\n')
const getStyle=await get('../player.css'),reviewStyle=await get('review.css')
const html=(await get('tests/layout.html'))
  .replace('/*STYLE*/',()=>[getStyle,reviewStyle].join('\n'))
  .replace('/*BUNDLE*/',()=>('const inputs='+JSON.stringify(sources)+'\n'+code).replace(/<\/script/gi,'<\\/script'))
await writeFile(new URL('index.html',base),html)
console.log('Offline review page',Buffer.byteLength(html),'bytes')


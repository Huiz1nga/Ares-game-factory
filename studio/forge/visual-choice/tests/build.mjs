// Copy only public runtime code into a local file. The production files are untouched.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {playerSource} from '../../embed.mjs'
const url=path=>new URL(path,import.meta.url)
const read=path=>readFile(typeof path==='string'?url(path):path,'utf8')
const encode=raw=>'data:text/javascript;base64,'+Buffer.from(raw).toString('base64')
const replace=(s,a,b)=>{
  assert.equal(s.split(a).length,2,'Source contract changed: '+a)
  return s.replace(a,()=>b)
}
const finish=await read('../../finish.mjs')
let adapted=replace(finish,'function decorate(create,layered=true)','function decorate(create,layered=true,choose=null)')
adapted=replace(adapted,'const {look,grade,tempo,...core}=config','const {look,grade,tempo,composition,...core}=config')
adapted=replace(adapted,'const vista=placesFor(core,layered)',
  'const base=placesFor(core,layered)\n    const vista=choose&&layered===true?choose(config,base):base')
const raw={
  engine:await read('../../../../production/forge/quest/index.mjs'),
  finish:adapted,
  player:await playerSource(await read('../../runtime.mjs'),{engine:'quest',world:'ink',pattern:'sweep'},read),
  layer:await read('../../scene-selection/index.mjs'),
  option:await read('../composition.mjs')
}
assert.doesNotMatch(raw.player,/^import /m)
const sources=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,encode(v)]))
const ui=replace(await read('../index.mjs'),"'./composition.mjs'",JSON.stringify(sources.option))
const hashes=Object.fromEntries(Object.entries({...raw,production:finish,ui}).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')]))
let html=replace(await read('demo.html'),'/*CSS*/',await read('../../player.css'))
html=replace(html,'/*BUNDLE*/','const sources='+JSON.stringify(sources)+',hashes='+JSON.stringify(hashes)+'\n'+ui+'\n')
const dest=process.argv.includes('--recheck')?'../evidence/recheck.html':'../index.html'
await writeFile(url(dest),html)
console.log('Wrote',dest,Buffer.byteLength(html),hashes)

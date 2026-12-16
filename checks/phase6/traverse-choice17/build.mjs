import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {assemble} from '../../../studio/forge/export.mjs'
const url=f=>new URL(f,import.meta.url)
const read=f=>readFile(url(f),'utf8')
const facts=JSON.parse(await read('facts.json'))
const native={}
for(const [engine,row] of Object.entries(facts.engines)){
  const kits=native[engine]={items:{}}
  for(const [key,choice] of Object.entries(row.choices)){
    const {html,recipe,slug}=await assemble(choice.recipe,read)
    assert.deepEqual(choice.config,recipe.applied)
    const [prefix,suffix,...extra]=html.split(JSON.stringify(recipe.applied))
    assert.ok(suffix&&!extra.length&&prefix.includes('import {createScene} from "data:'))
    // Keep each native standalone byte-for-byte. Factor out only the shared
    // prefix/suffix in the comparison page to avoid tripling embedded assets.
    const shared=prefix.replaceAll(recipe.title,"{{title}}")
    if(!kits.prefix)Object.assign(kits,{prefix:shared,suffix})
    assert.ok(kits.prefix.replaceAll("{{title}}",recipe.title)+JSON.stringify(choice.config)+kits.suffix===html,engine+" "+key)
    kits.items[key]={title:recipe.title,filename:slug+'.html',sha256:recipe.sha256}
  }
}
const payload=JSON.stringify({facts,native}).replaceAll('<','\\u003c')
const html=(await read('compare.in.html')).replace('/*DATA*/null',()=>payload)
await writeFile(url('compare.html'),html)
console.log('compare.html',Buffer.byteLength(html),'bytes')

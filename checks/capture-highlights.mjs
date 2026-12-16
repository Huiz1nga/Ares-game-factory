// Build the small client-only timeline from the exact controller inputs that made each film.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {sources} from '../studio/highlights/reels/source.mjs'
const source=new URL('../studio/highlights/',import.meta.url)
const manifest=JSON.parse(await readFile(new URL('reels/metadata.json',source),'utf8'))
const all=await sources()
const timeline={}
for(const {recipe,runs} of all){
  const match=manifest.clips.find(p=>p.id===recipe.id)
  for(const k of ['ids','config','cut','moduleSha256','proof'])assert.deepEqual(recipe[k],match[k])
  const {firstTick,lastTick,frames,stride}=recipe.cut
  const {engine,world,feel,pattern,seed,difficulty,target}=recipe.config
  timeline[recipe.id]={firstTick,lastTick,frames,stride,ids:recipe.ids,sig:[engine,world,feel,pattern,difficulty,seed,target].join('/'),runs}
}
const out=new URL('timeline.json',source)
if(process.argv.includes('--write'))await writeFile(out,JSON.stringify(timeline)+'\n')
else assert.deepEqual(timeline,JSON.parse(await readFile(out,'utf8')))
console.log('Verified',all.length,'source timelines.')

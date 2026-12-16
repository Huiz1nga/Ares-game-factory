import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {specs} from './model.mjs'
const url=p=>new URL(p,import.meta.url),read=p=>readFileSync(url(p),'utf8')
const base=read('template.html'), common=[read('model.mjs').replace(/^export /gm,''),read('scene.js'),read('ui.js')].join('\n')
assert.doesNotMatch(common,/\b(fetch|import|WebSocket|XMLHttpRequest|eval|require|localStorage|sessionStorage)\b|<\/script|https?:/)
for(const [i,s] of specs.entries()){
 const html=base.replaceAll('__TITLE__',s.title).replace('/*CODE*/',()=>('const index='+i+'\n'+common))
 const name=s.id+'.html'
 if(process.argv.includes('--check'))assert.equal(read(name),html)
 else writeFileSync(url(name),html)
 console.log(name,Buffer.byteLength(html))
}

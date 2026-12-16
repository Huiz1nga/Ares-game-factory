import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const code=[read('model.mjs').replace(/^export /gm,''),read('draw.js'),read('ui.js')].join('\n')
assert.ok(!/\b(fetch|eval|XMLHttpRequest|import|require|WebSocket|localStorage|document\.cookie)\b|https?:|<\/script/i.test(code))
const result=read('template.html').replace('/*__SCENE__*/',()=>code)
if(process.argv.includes('--check'))assert.equal(read('lab.html'),result)
else writeFileSync(new URL('lab.html',import.meta.url),result)
console.log('lab.html · '+Buffer.byteLength(result)+' bytes')

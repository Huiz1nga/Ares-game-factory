import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
function inline(path,name) {
  const body=read(path)
  assert.ok(!/^\s*import\s|<\/script|\beval\s*\(|\bfetch\s*\(/mi.test(body),path)
  return '(()=>{\n'+body.replace(/^export (?=function )/gm,'')+'\nreturn '+name+'})()'
}
const page=read('template.html')
  .replace('/*PLAYER*/',()=>read('../../../studio/forge/player.css'))
  .replace('/*BUNDLE*/',()=>[
    'const mountPlayer='+inline('../../../studio/forge/runtime.mjs','mountPlayer'),
    'const gestures='+inline('../../../studio/forge/gestures/index.mjs','createGestures'),
    'const story='+inline('../../forge/story/index.mjs','createScene'),
    'const quest='+inline('../../forge/quest/index.mjs','createScene'),
    'const withConsequence='+inline('index.mjs','withConsequence')
  ].join(';\n')+';')
assert.ok(!/<script\b[^>]*src=|@import|url\(\s*['"]?https?:/i.test(page))
const url=new URL('index.html',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(url,page)
else assert.equal(read('index.html')===page,true,'源或依赖有变化，请先确认再在独立副本重建。')
console.log('离线 HTML 字节',Buffer.byteLength(page))


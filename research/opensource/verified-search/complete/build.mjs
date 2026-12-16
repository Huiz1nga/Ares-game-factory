import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {compose,read,sha} from './merge.mjs'
const check=process.argv.includes('--check')
const save=(name,body)=>{
  if(check)assert.ok(read(name)===body,'输出有变化 '+name)
  else writeFileSync(new URL(name,import.meta.url),body)
}
const {catalog,totals,grid}=compose()
const prior=read('../page.html.in').split('<main>')[0]
const header=prior.replace('造场 · 玩法依据查询','造场 · 研发参考 · 465 仓').replace('</style>',()=>read('../combined/preview.css')+'\n'+read('style.css')+'\n</style>')
const body=read('body.in').replace('<!--PREVIEW-->',()=>read('../combined/preview.in'))
const packed=JSON.stringify(catalog)
const scripts=['../api.mjs','api.mjs','../probes.mjs','view.js','../combined/index.mjs','../combined/preview.js'].map(f=>read(f).replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
assert.doesNotMatch(scripts,/<\/script/i)
const html=header+body+'\n<script>\n(function(){\n"use strict"\nconst catalog='+packed.replaceAll('<','\\u003c')+'\nconst historyGrid='+JSON.stringify(grid)+'\n'+scripts+'\n})()\n</script></html>\n'
assert.doesNotMatch(html,/<script\s+src=|<iframe|<img\s|\bfetch\(|\bXMLHttpRequest\b|\beval\(|localStorage/)
totals.output={catalogSha256:sha(packed+'\n'),pageSha256:sha(html),htmlBytes:Buffer.byteLength(html)}
save('catalog.json',packed+'\n')
save('index.html',html)
save('inventory.json',JSON.stringify(totals,null,2)+'\n')
console.log(check?'已复算':'已生成',totals.unique,totals.output.htmlBytes)

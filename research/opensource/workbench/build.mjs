import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {items,groups} from './catalog.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const check=process.argv.includes('--check')
function emit(name,data){
  if(check)assert.equal(read(name),data,name+' 与源码或交付快照不符')
  else writeFileSync(new URL(name,import.meta.url),data)
}
const file=(name)=>({file:name,sha256:createHash('sha256').update(read(name)).digest('hex'),bytes:Buffer.byteLength(read(name))})
const catalog=read('catalog.mjs').replace(/^export /gm,'')
const source=[catalog,read('lookup.js').replace(/^import [^\n]+\n/,'').replace(/^export /gm,''),read('art.js'),read('ui.js')].join('\n')
assert.ok(!/\b(?:fetch|WebSocket|import|eval|XMLHttpRequest|localStorage|sessionStorage|require)\b|https?:|<\/script/i.test(source))
for(const [name,compact] of [['index.html',false],['compact.html',true]]){
  emit(name,read('template.html').replace('/*APP*/',()=>('const compact='+compact+'\n'+source)))
}
const booklet=groups.map(([base,group],g)=>({...file('../'+base+'/lab.html'),group,contains:items.filter(c=>c.g===g).map(c=>c.id)}))
const single=items.filter(c=>c.g===2).map(c=>({...file('../modulators/play/'+c.id+'.html'),contains:[c.id]}))
const manifest={
 note:'相对 workbench/。保留目录结构。随入口附带未来要点开的页面。所有原页均可单文件独立打开。',
 normal:['index.html',...booklet.map(b=>b.file),...single.map(b=>b.file)],
 compact:['compact.html',...booklet.map(b=>b.file)],
 entries:items.map(c=>({id:c.id,name:c.title,tab:c.tab,group:groups[c.g][1],singleFile:c.g===2?single[c.n].file:booklet[c.g].file,bookFile:booklet[c.g].file,step:c.step})),
 files:[...booklet,...single]
}
emit('manifest.json',JSON.stringify(manifest,null,2)+'\n')
console.log((check?'已核对':'已生成')+'两份索引、'+items.length+'个片段、'+manifest.files.length+'个独立页面')

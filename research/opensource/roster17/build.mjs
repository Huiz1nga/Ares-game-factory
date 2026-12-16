import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const shell=read('shell.in')
const js=read('view.js').replace('// MODEL',()=>read('model.mjs').replace(/^export /gm,''))
assert.doesNotMatch(js,/<\/script|\beval\(|\bfetch\(|\bXMLHttpRequest|localStorage|https?:\/\//i)
const out={
  'lab.js':js,
  'lab.html':shell.replace("script-src 'unsafe-inline'","script-src 'self'").replace('<!--SCRIPT-->','<script src="lab.js"></script>'),
  'offline.html':shell.replace('<!--SCRIPT-->',()=>'<script>\n'+js+'</script>')
}
for(const [name,data] of Object.entries(out)){
  if(process.argv.includes('--check'))assert.ok(read(name)===data,'生成物不同 '+name)
  else writeFileSync(new URL(name,import.meta.url),data)
}
console.log('OK',Object.keys(out).join(' '))

import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
const bundle=async f=>(await build({entryPoints:['field/'+f],bundle:true,write:false,minify:true,legalComments:'none',charset:'utf8',target:'es2021'})).outputFiles[0].text
const html=(await readFile('field/index.html','utf8'))
.replace('<link rel="stylesheet" href="./style.css">','<style>'+await bundle('style.css')+'</style>')

const js=await bundle('main.mjs')
const page=html.replace('<script type="module" src="./main.mjs"></script>',()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
if(!page.includes(js.slice(0,60))||/<script[^>]+src=|<link[^>]+stylesheet|[a-zA-Z]:[\\/]+Users[\\/]/.test(page))throw Error('Invalid pack')
await mkdir('release',{recursive:true});await writeFile('release/GoldenField.html',page)
console.log('GoldenField.html',Buffer.byteLength(page),'bytes')

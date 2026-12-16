import {createRequire} from 'node:module'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {validRules} from '../play/loop.mjs'
import {createHash} from 'node:crypto'
const root=new URL('../',import.meta.url)
const require=createRequire(import.meta.url)
const {build}=require('esbuild')
const read=f=>readFile(new URL(f,root),'utf8')
const opts={bundle:true,write:false,minify:true,legalComments:'none',charset:'utf8',target:'es2021',logLevel:'error'}
const js=(await build({...opts,entryPoints:[fileURLToPath(new URL('play/main.mjs',root))],format:'iife',platform:'browser'})).outputFiles[0].text
const css=(await build({...opts,entryPoints:[fileURLToPath(new URL('play/theme.css',root))]})).outputFiles[0].text
let doc=await read('play/index.html')
const rules=validRules(JSON.parse(await read('play/rules.json')))
if(!rules)throw Error('Invalid release settings')
doc=doc.replace('<html lang="zh-CN">','<html lang="zh-CN" data-portable="1">')
.replace('<link rel="stylesheet" href="./theme.css">',()=>'<style>'+css+'</style>')
.replace(/(<script type="application\/json" id="initial-rules">).*?(<\/script>)/,(_,a,b)=>a+JSON.stringify(rules)+b)
.replace('<script type="module" src="./main.mjs"></script>',()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
if(/<script[^>]+src=|<link[^>]+stylesheet|[a-zA-Z]:[\\/]+Users[\\/]/.test(doc))throw Error('Bad link or user path')
await mkdir(new URL('release/',root),{recursive:true})
await writeFile(new URL('release/Tidebreak.html',root),doc)
console.log('Tidebreak.html',Buffer.byteLength(doc),'bytes',createHash('sha256').update(doc).digest('hex'))

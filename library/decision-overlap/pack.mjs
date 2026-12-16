// Produce one self-contained offline experiment. The repository source files remain untouched.
import {readFileSync,writeFileSync} from 'node:fs'
const file=p=>new URL(p,import.meta.url)
const read=p=>readFileSync(file(p),'utf8')
const modules=new Map()
function load(path){
 const key=file(path).href
 if(modules.has(key))return modules.get(key).name
 const exposed=new Set()
 const body=read(path).replace(/^import\s*\{([^}]+)\}\s*from\s*'([^']+)'\s*$/gm,(_,symbols,ref)=>{
   const alias=load(new URL(ref,key))
   return 'const {'+symbols.replaceAll(/\s+as\s+/g,':')+'}='+alias+'\n'
 }).replace(/^export\s*\{([^}]+)\}\s*$/gm,(_,symbols)=>{
    for(const name of symbols.split(','))exposed.add(name.trim())
    return ''
 }).replace(/^export (function|const)\s+(\w+)/gm,(_,type,name)=>{
    exposed.add(name)
    return type+' '+name
 })
 if(/^(?:import|export)\s/m.test(body)||/<\/script/i.test(body))throw Error('Unbundled source in '+path)
 const name='unit_'+modules.size
 modules.set(key,{name,script:'const '+name+'=(()=>{\n'+body+'\nreturn {'+[...exposed].join(',')+'}\n})();\n'})
 return name
}
load('demo.mjs')
const source=[...modules.values()].map(m=>m.script).join('')
const html=read('index.html').replace('<link rel="stylesheet" href="./lab.css">',()=>'<style>\n'+read('lab.css')+'\n</style>')
 .replace('<script type="module" src="./demo.mjs"></script>',()=>'<script type="module">\n'+source+'\n</script>')
if(process.argv.includes('--save'))writeFileSync(file('demo.html'),html,{flag:'wx'})
else if(html.replaceAll('\r\n','\n')!==read('demo.html').replaceAll('\r\n','\n'))throw Error('Source changed. Preserved demo.html.')
console.log('offline HTML',Buffer.byteLength(html),'bytes,',modules.size,'modules')

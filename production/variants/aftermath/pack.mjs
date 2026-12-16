// 将完整模块封闭后离线使用，仅在构建时读取本地文件，不引入验证逻辑。
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {keys} from './play.mjs'
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const examples=JSON.parse(read('./replays.json')).map(r=>r.example)
const names=[...new Set(examples.map(r=>r.config.engine))]
function closure(path,exports){
 const source=read(path).replace(/^export function /gm,'function ')
 if(/^(import|export)\s/m.test(source)||/<\/script/i.test(source))throw Error('unexpected module content')
 return '(()=>{\n'+source+'\nreturn {'+exports+'}})()'
}
const factories=names.map(e=>e+':'+closure('../../forge/'+e+'/index.mjs','createScene')+'.createScene').join(',\n')
const api=closure('index.mjs','aftermathFor,wrapAftermath')
const header='const factories={'+factories+'}\nconst api='+api+'\n'+keys.toString()
const packed=read('./demo.template.html').replace('/*FACTORIES*/',()=>header).replace('/*FORKS*/',()=>JSON.stringify(examples))
const file=new URL('aftermath.html',import.meta.url)
if(process.argv.includes('--save'))writeFileSync(file,packed,{flag:'wx'})
else assert.equal(read('aftermath.html')===packed,true,'当前原文件与样例包不同，保留交付版本')
console.log('HTML',Buffer.byteLength(packed),'bytes',names)

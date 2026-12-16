import {readFileSync,writeFileSync} from 'node:fs'
import {branches} from './decisions.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim()
const embedded=branches.map(key=>{
 const [e]=key.split('.')
 const source=read('../../../production/forge/'+e+'/index.mjs')
 if(!source.includes('export function createScene(')||/^import /m.test(source))throw Error('Unsupported factory '+e)
 return 'engines.'+e+'=(()=>{\n'+source.replace('export function createScene','function createScene')+'\nreturn createScene\n})()'
})
const bundle=["'use strict'",'const engines={}',...embedded,read('decisions.mjs').replace(/^export /gm,''),read('view.js')].join(';\n')
if(/<\/script/i.test(bundle))throw Error('Unexpected script terminator')
const html=read('page.html.fragment').replace('/* bundle */',()=>bundle)
if(process.argv.includes('--check')){
 if(read('index.html')!==html)throw Error('Production or sources changed, standalone page needs rebuilding')
}else writeFileSync(new URL('index.html',import.meta.url),html+'\n')
console.log('本机单文件',Buffer.byteLength(html),'bytes',embedded.length,'scenes')

import {createHash} from 'node:crypto'
import {readFile,writeFile}from'node:fs/promises'
import {editions,prefix,portable} from './source.mjs'
const url=f=>new URL(f,import.meta.url)
const read=f=>readFile(url(f),'utf8')
const packs={}
for(const [feel,{window,config}]of Object.entries(editions)){
  const {html,filename}=await portable(feel)
  if(!html.match(/import \{createScene\} from "data:/))throw Error('请复核生产分享版的场景入口')
  packs[feel]={window,config,html,filename,sha:createHash('sha256').update(html).digest('hex')}
}
const mod='data:text/javascript;base64,'+Buffer.from(await read('lesson.mjs')).toString('base64')
const json=JSON.stringify({packs,prefix}).replaceAll('<','\\u003c')
const html=(await read('template.html')).replace('/*LESSON*/""',()=>JSON.stringify(mod)).replace('/*PACKS*/null',()=>json)
await writeFile(url('index.html'),html)
console.log('index.html',Buffer.byteLength(html),Object.values(packs).map(x=>x.filename))

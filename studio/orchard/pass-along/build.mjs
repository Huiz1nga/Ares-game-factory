import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {buildPassAlong} from './index.mjs'

const [target='3',difficulty='easy',...rest]=process.argv.slice(2)
if(rest.length||!/^[357]$/.test(target))throw Error('用法：node build.mjs [3|5|7] [easy|normal|hard]')
const {filename,html}=await buildPassAlong({target:Number(target),difficulty})
const path=new URL('./'+filename,import.meta.url)
try{
  await writeFile(path,html,{flag:'wx'})
}catch(error){
  if(error.code!=='EEXIST')throw error
  if(!(await readFile(path)).equals(Buffer.from(html)))throw Error('已有同名文件且内容不同，已保留原件。')
}
console.log(filename,Buffer.byteLength(html),'bytes',createHash('sha256').update(html).digest('hex'))

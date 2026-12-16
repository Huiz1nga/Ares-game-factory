import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {assemble} from '../../studio/forge/export.mjs'
const [file,dir='.local/forge']=process.argv.slice(2)
if(!file)throw Error('用法 node production/forge/build.mjs 配方.json 输出目录')
const recipe=JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''))
const out=await assemble(recipe,url=>readFile(url,'utf8'))
if(recipe.sha256&&recipe.sha256!==out.recipe.sha256)throw Error('组件版本有变化，与原快照不一致。请保留原离线成品，并在工作台另存新版。')
await mkdir(dir,{recursive:true})
for(const [ext,body] of [['html',out.html],['json',JSON.stringify(out.recipe,null,2)]]){
  const dest=join(dir,out.slug+'.'+ext)
  try{await writeFile(dest,body,{flag:'wx'})}catch(e){
    if(e.code!=='EEXIST'||(await readFile(dest,'utf8'))!==body)throw e
  }
}
console.log(out.slug,out.recipe.sha256)

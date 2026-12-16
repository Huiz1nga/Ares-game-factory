import {mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {args} from '../samples.mjs'
export {args,draw,provenance,defaults} from '../samples.mjs'

export const local=fileURLToPath(new URL('../../../../.local/duet-qa/k/',import.meta.url))

export async function prepare(name){
  const dir=args('out')||name+'-'+Date.now()
  if(!/^[\w-]+$/.test(dir))throw Error('Use a fresh folder name')
  const folder=path.join(local,dir)
  await mkdir(local,{recursive:true});await mkdir(folder)
  const save=async (file,data)=>{
    if(!/^[\w.-]+$/.test(file)||file.startsWith('.'))throw Error(file)
    const buf=Buffer.isBuffer(data)?data:JSON.stringify(data,null,2)+'\n'
    await writeFile(path.join(folder,file),buf,{flag:'wx'})
    return path.join(folder,file)
  }
  return {folder,save}
}

import {createHash} from 'node:crypto'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,resolve,dirname} from 'node:path'
import {readFileSync,writeFileSync,existsSync,lstatSync,realpathSync,mkdirSync} from 'node:fs'
export const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../../..')
export const local=join(root,'.local','bench-next'),H=join(local,'H'),ref='checks/phase5c/audit/'
export const must=(x,reason='invalid')=>{if(!x)throw Error(reason)}
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const digest=x=>sha(JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
  Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v))
export const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
export const read=p=>{must(lstatSync(p).isFile()&&realpathSync(p)===resolve(p),'untrusted file');return readFileSync(p)}
export const doc=p=>JSON.parse(read(p))
export function safeDir(p){
  p=resolve(p)
  must(p===local||p.startsWith(local+'/')||p.startsWith(local+'\\')||p===here,'scope')
  if(!existsSync(p))mkdirSync(p,{recursive:true})
  must(lstatSync(p).isDirectory()&&realpathSync(p)===p,'directory')
  return p
}
export function write(p,bytes){
  safeDir(dirname(p))
  writeFileSync(p,bytes,{flag:'wx',flush:true})
}
export const save=(p,data)=>write(p,JSON.stringify(data,null,2)+'\n')
export const moduleAt=(dir,p)=>import(pathToFileURL(join(dir,p)).href)
export const validator=(dir,name)=>moduleAt(dir,ref+name+'.mjs')
export function pinned(){
  const data=read(join(root,'docs/pm/evidence/phase5c/selected-candidate.json'))
  must(sha(data)==='138a16de49a91cd1b635d3e9e7bfb43f4f5d21cb1d32d0df4ac463d3e1218ae0','H metadata')
  const {inventory}=JSON.parse(data)
  must(digest(inventory.doc)===inventory.key&&inventory.key==='1e9f646feb0810a159466025faaaaa7c48151f9e602050c0b951106d4268bb7d','H registration')
  return {...inventory.doc.allowed,...inventory.doc.host}
}
export function verify(dir,files){
  must(Object.keys(files).length>=95,'missing snapshot')
  for(const [p,h] of Object.entries(files)){
    must(/^[a-zA-Z0-9_./-]+\.mjs$/.test(p)&&!p.includes('..')&&!p.startsWith('/')&&sha(read(join(dir,p)))===h,'source changed')
  }
}
export function verifyH(){
  const files=pinned()
  must(Object.keys(files).length===112,'H count')
  verify(H,files)
  return files
}

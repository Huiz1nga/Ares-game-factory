// Content identity for both the runner and the release adapter. No build-step imports.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
export const fileHash=file=>hash(fs.readFileSync(file))
export const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
export const write=(file,data)=>fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n')
export function digest(root){
  const files=[]
  function visit(dir){
    const stat=fs.lstatSync(dir)
    assert(!stat.isSymbolicLink(),'Symlink or junction in build')
    if(stat.isDirectory()){
      for(const name of fs.readdirSync(dir).sort())visit(path.join(dir,name))
    }else{
      assert(stat.isFile(),'Unexpected entry')
      files.push([path.relative(root,dir).split(path.sep).join('/'),stat.size,fileHash(dir)])
    }
  }
  visit(root)
  assert(files.length,'No files to review')
  return hash(JSON.stringify(files))
}
export function safeFile(root,rel){
  assert(typeof rel==='string'&&rel&&!path.isAbsolute(rel)&&!rel.includes('\\')&&!rel.includes(':')&&rel.split('/').every(t=>t&&!['.','..'].includes(t)),'Invalid relative file')
  let p=path.resolve(root)
  for(const t of rel.split('/')){
    p=path.join(p,t)
    assert(!fs.lstatSync(p).isSymbolicLink(),'Symlink or junction in path')
  }
  assert(fs.statSync(p).isFile())
  return p
}

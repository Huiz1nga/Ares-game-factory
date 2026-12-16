import Ajv2020 from 'ajv/dist/2020.js'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile, realpath, lstat, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, relative } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { catalog, check, allowManifest, validatePlay, maxExpanded, maxCompressed } from './catalog.mjs'

export const root = fileURLToPath(new URL('../../',import.meta.url))
export const sha = bytes => createHash('sha256').update(bytes).digest('hex')
export const schemaBlob = '270116c6bcee8b2ba690ca79ee655216145258e9'
const path='docs/drafts/game-manifest.schema.json'
export function git(cwd,...args) {
  return execFileSync('git',args,{cwd,env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'},timeout:90000,windowsHide:true})
}
export async function getSchema() {
  // Read the exact Git blob, not a CRLF-converted working copy. Never run code from the upstream repository.
  const local=process.env.PARABOX_REPO
  const dir=local||await mkdtemp(join(tmpdir(),'ares-schema-'))
  try {
    if(!local)git(root,'clone','-q','--no-checkout','--single-branch','--branch','main','--depth','1',
      'https://github.com/megaCooker/parabox-monorepo.git',dir)
    const revision=git(dir,'rev-parse','origin/main').toString().trim()
    const blob=git(dir,'show',revision+':'+path)
    const hash=createHash('sha1').update('blob '+blob.length+'\0').update(blob).digest('hex')
    check(hash===schemaBlob,'Parabox 清单草案已变更，需核对已支持的字段和版本后再交付')
    const validate=new Ajv2020({strict:false,allErrors:true}).compile(JSON.parse(blob))
    return {validate,revision}
  } finally { if(!local)await rm(dir,{recursive:true,force:true}) }
}
async function file(dir,rel,limit){
  const full=resolve(dir,rel),st=await lstat(full)
  check(st.isFile()&&st.size>0&&st.size<=limit && relative(await realpath(dir),await realpath(full))===relative(dir,full),'非法或超限资源 '+rel)
  return readFile(full)
}
export function inspect(game,manifest,bytes,validate){
  check(validate(manifest),'不符合 Parabox 清单草案 '+JSON.stringify(validate.errors||[]))
  allowManifest(game,manifest)
  check(bytes.length<=maxCompressed&&sha(bytes)===manifest.artifact.sha256,'压缩包散列或大小不匹配')
  const unpacked=gunzipSync(bytes,{maxOutputLength:maxExpanded})
  const play=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(unpacked))
  validatePlay(game,play)
  return {bytes:bytes.length,expanded:unpacked.length}
}
export async function verify(dir,validate){
  return Promise.all(catalog.map(async game=>{
    const manifest=JSON.parse(await file(dir,'manifests/'+game.id+'.json',8192))
    allowManifest(game,manifest)
    const bytes=await file(dir,manifest.artifact.path,maxCompressed)
    return {gameId:game.id,manifest,...inspect(game,manifest,bytes,validate),sha256:sha(bytes)}
  }))
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  check(process.argv[2],'用法：node integration/parabox/verify.mjs <解压目录>')
  const {validate}=await getSchema()
  for(const row of await verify(resolve(process.argv[2]),validate))console.log('OK',row.gameId,row.sha256)
}

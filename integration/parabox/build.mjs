import { readFile, writeFile, mkdir, mkdtemp, rm, cp, symlink } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { root, sha, verify } from './verify.mjs'
import { catalog, describe } from './catalog.mjs'
import { distribute } from '../../games/flagships/09-alpine-world/tools/distribute.mjs'
import { fieldPack } from './field.mjs'

const here=join(root,'integration/parabox')
const games=join(root,'games/flagships')
async function write(path,bytes) {
  await mkdir(dirname(path),{recursive:true})
  await writeFile(path,bytes,{flag:'wx'})
}
const json=obj=>JSON.stringify(obj,null,2)+'\n'
async function buildPlayer(game) {
  if(game.id==='alpine-line'){
    const dir=await mkdtemp(join(tmpdir(),'ares-alpine-'))
    try{
      await distribute({dir,version:game.version})
      return await readFile(join(dir,'play.json.gz'))
    }finally{await rm(dir,{recursive:true,force:true})}
  }
  if(game.id==='echo-crash'){
    const source=join(games,'10-echo-crash')
    const cwd=await mkdtemp(join(tmpdir(),'ares-echo-'))
    try{
      // The original packer writes to dist and exports. Keep the standalone checkout untouched.
      for(const name of ['src','tools','tests','handoff','package.json','package-lock.json']){
        await cp(join(source,name),join(cwd,name),{recursive:true})
      }
      await symlink(join(source,'node_modules'),join(cwd,'node_modules'),'junction')
      for(const tool of ['build','pack']){
        execFileSync(process.execPath,['tools/'+tool+'.mjs'],{cwd,windowsHide:true,timeout:90000})
      }
      return await readFile(join(cwd,'dist/play.json.gz'))
    }finally{await rm(cwd,{recursive:true,force:true})}
  }
  if(game.id==='golden-field')return gzipSync(JSON.stringify(await fieldPack()),{level:9})
  throw Error('未登记的游戏')
}

export async function buildKit(dir,validate) {
  for(const game of catalog){
    const bytes=await buildPlayer(game)
    const manifest=describe(game,sha(bytes))
    await write(join(dir,manifest.artifact.path),bytes)
    await write(join(dir,'manifests',game.id+'.json'),json(manifest))
  }
  const verified=await verify(dir,validate)
  // embed the same trusted registry into HTTP and local previews. Only the latter contains game bytes.
  const rows=verified.map(({manifest,bytes,expanded})=>({manifest,bytes,expanded}))
  const html=await readFile(join(here,'host.html'),'utf8')
  const js=(await build({entryPoints:[join(here,'host.mjs')],bundle:true,write:false,charset:'utf8',
    target:'es2022',format:'iife',legalComments:'inline'})).outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
  const preview=embedded=>html.replace('<!--HOST-->',()=>'<script>const releases='+JSON.stringify(rows)+
    ';const embedded='+JSON.stringify(embedded)+';\n'+js+'</script>')
  await write(join(dir,'host.html'),preview(null))
  const players={}
  for(const {manifest:m} of rows)players[m.gameId]=(await readFile(join(dir,m.artifact.path))).toString('base64')
  await write(join(dir,'index.html'),preview(players))
  await write(join(dir,'catalog.json'),json(rows))
  await write(join(dir,'README.md'),await readFile(join(here,'HANDOFF.md')))
  return verified
}

// The single-file experiments deliberately use inline scripts offline.
// Build an equivalent same-origin edition for the web without relaxing site policy.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {dirname,posix} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root='research/opensource/workbench/',dest='studio/experiments/'
const manifest=JSON.parse(await readFile(root+'manifest.json','utf8'))
const digest=data=>createHash('sha256').update(data).digest('hex')
let total=0
async function emit(name,body){
  if(process.argv.includes('--write')){
    await mkdir(dirname(name),{recursive:true})
    await writeFile(name,body,'utf8')
  }
  const normalized=(await readFile(name,'utf8')).replaceAll('\r\n','\n')
  assert.equal(digest(normalized),digest(body),name)
  total+=Buffer.byteLength(body)
}
for(const f of manifest.normal){
  const file=posix.normalize('workbench/'+f)
  assert.match(file,/^[a-z-]+\/(?:play\/)?[a-z-]+\.html$/)
  const proof=manifest.files.find(x=>x.file===f)
  const original=await readFile(root+f)
  if(proof)assert.equal(digest(original),proof.sha256)
  else assert.equal(f,'index.html')
  const html=original.toString('utf8').replaceAll('\r\n','\n')
  const matches=[...html.matchAll(/<script>([\s\S]*?)<\/script>/giu)]
  assert.equal(matches.length,1)
  const js=file.replace(/\.html$/,'.js')
  const tag='<script src="./'+posix.basename(js)+'"></script>'
  const page=html.replace(matches[0][0],()=>tag)
    .replace(/script-src\s+'unsafe-inline'/giu,"script-src 'self'")
  assert.doesNotMatch(page,/\son[a-z]+=\s*["']|<script>|script-src\s+'unsafe-inline'/iu)
  await emit(dest+file,page)
  await emit(dest+js,matches[0][1].trim()+'\n')
}
console.log('Web lab',manifest.normal.length,'pages',total,'bytes, external scripts only')

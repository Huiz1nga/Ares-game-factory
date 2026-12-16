import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, resolve, dirname } from 'node:path'
import { compile, readWorkspace, publishLocal, fork } from './pack.mjs'
const here=fileURLToPath(import.meta.url)
export const source=dirname(here)
export const output=resolve(source,'../../output/交付/技术对齐-1216/三包联调')
export function build(root) {
  mkdirSync(root,{recursive:true})
  const base=join(root,'versions')
  const original=compile(readWorkspace(join(source,'sample')))
  const originalPath=publishLocal(original,base)
  const derivative=fork(readFileSync(join(originalPath,'full.json.gz')),'v2','target',5)
  publishLocal(derivative,base)
  for(const name of ['host.mjs','host.html'])writeFileSync(join(root,name),readFileSync(join(source,name)),{flag:'wx'})
  writeFileSync(join(root,'README.md'),readFileSync(join(source,'handoff.md')),{flag:'wx'})
  return root
}
if(process.argv[1] && resolve(process.argv[1])===here)console.log(build(output))

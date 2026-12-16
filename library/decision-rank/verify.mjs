// No write modes are exposed through this entry point.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
function run(file,args=[],flags=[]){
 const path=fileURLToPath(new URL(file,import.meta.url))
 const child=spawnSync(process.execPath,[...flags,path,...args],{stdio:'inherit',windowsHide:true})
 if(child.error)throw child.error
 if(child.status!==0)process.exit(child.status||1)
}
const arg=process.argv.slice(2)
if(arg.some(x=>!['--live','--sources'].includes(x)))throw Error('Expected --live and/or --sources')
if(arg.includes('--sources')){
 run('build.mjs')
 run('trail.mjs')
}
run('audit.mjs',arg.includes('--live')?['--live']:[])
run('review.mjs')
run('index.test.mjs',[],['--test'])

import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const full=process.argv.includes('--source')
const integrated=process.argv.includes('--integration') // local JS import, never a server request
const run=(name,args=[],options=[])=>execFileSync(process.execPath,
 [...options,fileURLToPath(new URL(name+'.mjs',import.meta.url)),...args],
 {env:{...process.env,ROLE_MATCH_SOURCE:full?'1':'0'},windowsHide:true,stdio:'inherit'})
if(full){
 run('build')
 run('qualify')
}
run('role.test',[],['--test'])
run('audit',integrated?['--live']:[])
run('report',integrated?['--integration']:[])

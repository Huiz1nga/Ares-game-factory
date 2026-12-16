// Default verification needs only this frozen directory. --source checks
// the working catalog, current production variants and local source cache too.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const local=path=>fileURLToPath(new URL(path,import.meta.url))
function run(...args){execFileSync(process.execPath,args,{windowsHide:true,stdio:'inherit'})}
run('--test',local('review.test.mjs'))
if(process.argv.includes('--source')){
 for(const name of ['freeze','dispatch','board'])run(local(name+'.mjs'),'--verify')
}

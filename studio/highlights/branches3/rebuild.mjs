import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const mode=process.argv.slice(2).join(' ')
if(!['','--check','--record','--merged'].includes(mode))throw Error('用法 node rebuild.mjs [--check|--record|--merged]')
const run=(name,...args)=>execFileSync(process.execPath,[fileURLToPath(new URL(name+'.mjs',import.meta.url)),...args],
  {stdio:'inherit',windowsHide:true})
if(mode==='--record'){
  run('build')
  run('verify','--save')
  run('board')
  run('entry','--save')
  run('audit','--save')
}else{
  run('audit')
  if(mode==='--check'||mode==='--merged'){
    run('verify')
    run('entry',...(mode==='--merged'?['--merged']:[]))
  }
}

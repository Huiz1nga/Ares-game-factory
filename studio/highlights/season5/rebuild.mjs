// 默认只读。传 --media 重新解码并复演，--record 重录并刷新全部验收产物。
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const mode=process.argv.slice(2).join(' ')
if(!['','--media','--record'].includes(mode))throw Error('用法 node rebuild.mjs [--media|--record]')
const run=(name,...args)=>execFileSync(process.execPath,[fileURLToPath(new URL(name+'.mjs',import.meta.url)),...args],
  {stdio:'inherit',windowsHide:true})
const write=mode==='--record',save=write?['--save']:[]
if(write)run('build')
if(mode)run('verify',...save)
if(write){
  run('mobile')
  run('board')
}
run('replay')
run('pack',...save)

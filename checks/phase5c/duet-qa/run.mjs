// One new run, same options and scopes as the recorded QA. Pass --seed=... for exact retrieval.
import {spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('.',import.meta.url))
const prefix='qa-'+Date.now()+'-'
const seed=process.argv.find(x=>x.startsWith('--seed='))||'--seed='+randomBytes(4).readUInt32LE(0)
if(!/^--seed=[1-9]\d*$/.test(seed)||Number(seed.slice(7))>4294967295)throw Error('Expected a positive 32-bit seed')
console.log(prefix,seed)
for(const [script,folder,...options] of [
  ['measure','measure'],['timing','timings'],['layout','layouts'],['flows','flows'],
  ['matrix','live'],['matrix','repeat','--engines=pulse,quest,logic,duel,settle'],
  ['matrix','slower','--engines=jump,quest','--hand=weight.think'],['pack']
]){
  const target=folder?'--out='+prefix+folder:'--prefix='+prefix
  const result=spawnSync(process.execPath,[script+'.mjs',seed,target,...options],{cwd,windowsHide:true,stdio:'inherit'})
  if(result.error)throw result.error
  if(result.status!==0)throw Error('Verify local studio availability or review '+script+' output')
}

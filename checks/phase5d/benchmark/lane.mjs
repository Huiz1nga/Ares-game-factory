import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {here,ref,must,pinned,sha,read} from './paths.mjs'
const source=join(here,'worker.mjs')
export function permitted(files){
  const code=Object.keys(files).filter(k=>!k.startsWith(ref)||new RegExp('^'+ref+
    '(actions/(contracts|drivers|events|probe)|bridge/(plan|clock|control|join)|signals|draw|supplement/(candidate|choice|drivers|later|run|spacing|witness)|commons/(boards|causal|transactions|queue))\\.mjs$').test(k))
  const fixed=pinned()
  must(code.every(k=>k.endsWith('.mjs')&&!k.includes('..')&&(!k.startsWith(ref)?/^(production|library|studio|fusion|lab)\//.test(k):files[k]===fixed[k])),'dependency mismatch')
  return code
}
export function launch({dir,files},request){
  const paths=permitted(files)
  const args=['--permission','--no-warnings','--disallow-code-generation-from-strings',
    ...[...paths.map(k=>join(dir,k)),source].map(k=>'--allow-fs-read='+k),source]
  must(args.join(' ').length<31000,'long dependency command')
  return new Promise(resolve=>{
    const child=spawn(process.execPath,args,{cwd:dir,windowsHide:true,env:{},stdio:['pipe','pipe','pipe']})
    let size=0,cause
    const chunks=[]
    const terminate=error=>{cause??=error;child.kill()}
    const deadline=setTimeout(()=>terminate('worker_timeout'),30000)
    child.on('error',e=>terminate(e.code==='ENOMEM'?'memory_error':'worker_spawn'))
    child.stdin.on('error',()=>terminate('worker_pipe'))
    child.stderr.resume()
    child.stdout.on('data',b=>{
      size+=b.length
      if(size>4000000)return terminate('worker_limit')
      chunks.push(b)
    })
    child.on('close',status=>{
      clearTimeout(deadline)
      if(cause||status!==0){resolve({error:cause??([0xc0000017,0xc000012d].includes(status>>>0)?'memory_error':'worker_exit')});return}
      try{
        const x=JSON.parse(Buffer.concat(chunks))
        must(x.ok===true&&(request.op==='ready'?x.denied===true&&x.count===paths.length+1:Array.isArray(x.row?.issues)))
        resolve(x)
      }catch{resolve({error:'worker_format'})}
    })
    child.stdin.end(JSON.stringify(request))
  })
}
export async function pilot(bundle){
  const x=await launch(bundle,{op:'ready'})
  must(x.ok,'pilot failed')
  return {ready:true,isolated:x.denied,allow:x.count,worker:sha(read(source))}
}

// Only publicly registered methods and hashes. No private paths opened, even for metadata checks.
import {readFileSync,lstatSync,realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {hash,jsonHash} from '../draw.mjs'
import {must,digest,options,slots,same} from '../bridge/plan.mjs'
import {binding} from './packet.mjs'

export function regular(file){
  const path=file instanceof URL?fileURLToPath(file):file
  must(lstatSync(path).isFile()&&realpathSync(path)===resolve(path),'unsafe audit file')
  return readFileSync(path)
}
const text=name=>regular(new URL('../'+name,import.meta.url)).toString('utf8').replaceAll('\r\n','\n')
const object=name=>JSON.parse(text(name))
const registered='be9fd0cfcf9dfdadd999ef0ddd9862c6af0004f935c25388e5e1bd3c300f5ecd'
const publicA=['protocol.json','baseline.mjs','pinned.mjs','draw.mjs','signals.mjs','rubric.mjs',
  'receipts.mjs','seal.mjs','audit.test.mjs','.gitignore']
const publicB=['contracts.mjs','events.mjs','probe.mjs','drivers.mjs','visual.mjs','reduce.mjs','check.mjs',
  'actions.test.mjs','register.mjs','../draw.mjs','../signals.mjs','../receipts.mjs','../protocol.json']
const checkList=(map,files,folder='',deferred=[])=>{
  must(same(Object.keys(map).sort(),[...files,...deferred].sort()),'registration file list')
  for(const name of files)must(hash(text(folder+name))===map[name],'method source mismatch')
}
export function publicMetadata(){
  const meta=object('registration.json'),b=object('actions/registration.json')
  const claim=object('claim.json'),pub=object('commitment.json')
  must(jsonHash([meta,b,claim,pub])===registered,'prior public commitment changed')
  binding(meta,claim,pub)
  const {registration,...doc}=b
  must(jsonHash(doc)===registration,'action protocol changed')
  checkList(meta.files,publicA,'',['pool.json','historical.json'])
  checkList(b.manifest.sources,publicB,'actions/')
  const p=object('protocol.json')
  must(p.id===meta.protocol&&p.base===meta.base&&p.mode==='internal-synthetic'&&p.humanEvidence===false&&
    p.population.identityHash===meta.identityHash&&p.population.idHash===meta.idHash&&p.population.size===meta.size&&
    p.sample.rows===meta.count&&same(p.sample.roles,slots)&&same(p.sample.opts,options),'scope changed')
  const prior={registered,A:meta.registration,B:registration,method:'11e-full-order',size:meta.count,
    population:meta.size,roles:slots,options,credit:'pending_independent_evidence'}
  return {meta,claim,pub,prior,protocols:digest(prior)}
}

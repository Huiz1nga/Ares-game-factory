import {source,publish,digest,protocol,read} from './input.mjs'
import {classify,reader,risks} from './current.mjs'
import {decisions} from './families.mjs'
import {games} from '../../fusion/weave/components.mjs'

const records=[]
const rules=Object.fromEntries(['protocol.json','scope.md','input.mjs','current.mjs','families.mjs','freeze.mjs',
 '../../fusion/weave/catalog.mjs','../../fusion/weave/components.mjs','../../fusion/weave/evidence.mjs'].map(file=>[file,digest(read(file))]))
for await(const {inputs,first,alternative,...meta} of source()){
  const q=reader(inputs),grade=classify(q,first)
  const altCore=alternative.filter(v=>classify(q,v).grade==='core').map(v=>v.engine+'.'+v.pattern)
  records.push({...meta,info:digest(inputs),first,...grade,altCore,warn:risks(q),families:decisions(q)})
}
const current=Object.fromEntries(Object.entries(games).map(([k,v])=>[k,{variants:v.variants,omits:v.omits}]))
const matrix=records.map(x=>JSON.stringify(x)).join(',\n')
const scope={rules,sha256:digest(records),count:records.length,current}
const save=process.argv[2]==='--lock'
publish('matrix.json','[\n'+matrix+'\n]',save)
publish('stamp.json',scope,save)
console.log('Catalog',records.length,scope.sha256)

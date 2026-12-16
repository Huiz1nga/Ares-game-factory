import {choose,locked,sha,save,getSource,blind,alphabet,read,load} from './frame.mjs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
if(args.includes('--lock')){
 const p=choose()
 save('plan.json',JSON.stringify({...p,created:new Date().toISOString(),method:sha(read('frame.mjs'))},null,2))
}
const p=locked()
if(args.includes('--seal-needs')){
 assert.equal(read('needs.tsv').split('\n').length,144)
 save('needs-lock.json',JSON.stringify({plan:p.digest,needs:sha(read('needs.tsv')),created:new Date().toISOString()}))
}
if(args.includes('--live')){
 const latest=choose()
 console.log({size:latest.size,sourceChanged:latest.source!==p.source,sampleChanged:latest.digest!==p.digest,gamesChanged:sha(latest.games)!==sha(p.games)})
}
const mode=args[0]
if(['--source','--options'].includes(mode)){
 const a=Number(args[1]),b=Number(args[2])
 assert.ok(1<=a&&a<=b&&b<=144)
 const options=mode==='--options'
 if(options)assert.equal(sha(read('needs.tsv')),load('needs-lock.json').needs)
 for(const x of p.sample.slice(a-1,b)){
  const r=getSource(x.code)
  const text=[...new Set([r.genre,...(r.play||[])])].join('、')
  const brief=(r.summary||'').replace(/《[^》]*》/g,'□').replaceAll(r.title,'□').replace(/\s+/g,' ')
  if(!options){console.log(x.no,text,brief);continue}
  console.log(read('needs.tsv').split('\n')[x.no-1].replace(/\t/g,' '),blind(x).map((k,i)=>alphabet[i]+'='+k).join(' '))
 }
}else console.log({seed:p.seed,size:p.size,sample:p.sample.length,digest:p.digest,source:p.source,groups:p.groups,
 bins:[0,1,2,3].map(i=>p.sample.filter(x=>x.stratum===i).length)})

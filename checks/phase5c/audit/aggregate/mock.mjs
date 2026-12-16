// Entirely artificial encrypted F-schema archive in memory. No live file reader.
import {randomBytes,createCipheriv,createHmac} from 'node:crypto'
import {synthetic,unpack,dpapi} from '../custody/packet.mjs'
import {digest} from '../bridge/plan.mjs'
import {examples} from './fixture.mjs'

export function mockArchive(){
  const fake=synthetic(),{meta,pub,claim}=fake
  const protocols=digest('artificial-G')
  const inventory={doc:{artificial:true}}
  inventory.key=digest(inventory.doc)
  const doc={protocols,inventory},expectation=digest(doc)
  const marker={mode:'simulation',registration:meta.registration,expectation,expected:inventory.key,protocols}
  const scope={expected:inventory.key,protocols:digest(marker)}
  const t=unpack(fake,scope),memory=new Map()
  try{
    const run='out-'+t.frame.slice(0,28)
    const archive=createHmac('sha256',t.key).update('11f/ordered-output')
    const add=(n,kind,record)=>{
      const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',t.key,iv)
      c.setAAD(Buffer.from(JSON.stringify(['commons-11e',run,digest(t.grant),n,kind])))
      const data=Buffer.concat([c.update(JSON.stringify(record)),c.final()])
      memory.set(n+kind,Buffer.concat([iv,c.getAuthTag(),data]))
    }
    for(const {row,affected} of examples()){
      const n=row.n,request=t.commitments[n-1]
      row.binding={request,ordered:digest(t.read(n)),build:scope.expected}
      const receipt={request,trace:digest(row),affected},identity=digest(receipt)
      add(n,'claim',{identity,at:'artificial'});add(n,'result',{identity,result:row})
      archive.update(JSON.stringify([n,receipt]))
    }
    // These totals come from the twenty designed cases, not from the reducer under test.
    const result={archive:archive.digest('hex'),sourceReceipts:'pending',humanEvidence:false,received:1000,
      claims:750,unavailable:150,unknown:100,exceptions:50,orphans:50,identityAffectedRows:50,
      counts:{total:1000,roles:3000,AReplay:0,BReplay:450,triggered:600,objectiveAndReplay:650,controls:500,
        pairedWorld:550,controlsAndArt:400,overOriginalCap:50,missingArt:400,needsConfirmation:50,missingSources:1000}}
    const wrap=overrides=>dpapi('Protect',Buffer.from(JSON.stringify({record:marker,result:{...result,...overrides}})),scope.protocols)
    const args={metadata:{meta,pub,claim,protocols},doc,expectation,marker,summaryBytes:wrap({}),
      loadPacket:()=>({poolText:JSON.stringify(fake.pool),blob:Buffer.from(fake.blob)}),
      readEntry:(label,n,k)=>{
        if(label!==run)throw Error('run scope')
        return Buffer.from(memory.get(n+k))
      },synthetic:true}
    return {args,wrap}
  }finally{t.close()}
}

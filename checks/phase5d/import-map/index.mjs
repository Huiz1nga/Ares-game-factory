// Standalone browser proposal. The host supplies two trusted compilers and an OUT-OF-BAND
// register of previously archived development downloads. No IO beyond the chosen File
// and the injected offline assemblers. Never use a field in the selected file as a receipt.
const hashPattern=/^[0-9a-f]{64}$/
const isHash=x=>typeof x==='string'&&hashPattern.test(x)
const serial=x=>JSON.stringify(x,null,2)
const same=(a,b)=>serial(a)===serial(b)
const utf8=new TextEncoder()
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
const fail=code=>{throw new Error(code)}
const requireThat=(ok,code)=>{if(!ok)fail(code)}
function shape(obj,names,optional=[]){
  requireThat(obj&&typeof obj==='object'&&Object.getPrototypeOf(obj)===Object.prototype&&
    names.every(k=>Object.hasOwn(obj,k))&&Object.keys(obj).every(k=>names.includes(k)||optional.includes(k)),'shape')
}
function parse(text){
  let v
  try{v=JSON.parse(text)}catch{fail('parse')}
  shape(v,['version','ids','options','title','applied','sha256'])
  requireThat(v.version===1&&Array.isArray(v.ids)&&v.ids.length===3&&new Set(v.ids).size===3&&
    v.ids.every(x=>typeof x==='string'&&x.length>0)&&typeof v.title==='string'&&v.title&&isHash(v.sha256),'identity-shape')
  const o=v.options
  shape(o,['seed','target','difficulty','picks'],['challenge'])
  requireThat(Number.isInteger(o.seed)&&o.seed>=1&&o.seed<=9999&&[3,5,7].includes(o.target)&&
    ['easy','normal','hard'].includes(o.difficulty)&&
    (!Object.hasOwn(o,'challenge')||o.challenge==='decision')&&
    Array.isArray(o.picks)&&o.picks.length===3&&o.picks.every(x=>x===null||typeof x==='string'&&x.length>0&&x.length<=52),'options')
  shape(v.applied,['engine','pattern','world','feel','seed','target','difficulty'],['tempo','look','grade','challenge'])
  requireThat(typeof o.picks[0]==='string'&&/^\?[a-z]+\.(sweep|switch|pulse)$/.test(o.picks[0]),'answer-shape')
  // Only the unmodified, pretty-printed browser download is eligible. In particular
  // JSON duplicate keys, extraneous content and normalization are not silently accepted.
  requireThat(serial(v)===text,'canonical')
  return v
}
function oldAnswer(api,row,key){
  requireThat(api.question(row,0)?.choices.some(c=>'?'+c.value===key),'not-in-old-menu')
  const answer=api.offer(row,0,key)
  requireThat(answer?.mode==='custom'&&answer.rule==='author-answer'&&answer.confidence==='manual'&&
    answer.key===key&&key==='?'+answer.engine+'.'+answer.pattern,'old-answer')
  return answer
}
function resolveRoles(old,current,recipe){
  return recipe.ids.map((id,i)=>{
    const record=old.records.get(id),live=current.records.get(id)
    const row=old.api.byId.get(id),next=current.api.byId.get(id)
    requireThat(record?.id===id&&live?.id===id&&same(record,live)&&row?.id===id&&next?.id===id&&
      row.title===record.title&&next.title===live.title&&row.en===record.en&&next.en===live.en,'record')
    if(i!==0){
      const key=recipe.options.picks[i]
      const before=old.api.offer(row,i,key),after=current.api.offer(next,i,key)
      requireThat(before&&after&&before.key===after.key&&before.mode===after.mode,'other-slot')
      if(key?.startsWith('?')){
        requireThat(old.api.question(row,i)?.choices.some(c=>'?'+c.value===key)&&
          current.api.question(next,i)?.choices.some(c=>'?'+c.value===key),'other-answer')
      }
    }
    return {row,next}
  })
}

export function createImportMap({old,active,receipts=[]}){
  requireThat(isHash(old.graph)&&isHash(active.graph)&&old.graph!==active.graph,'source-graph')
  const trusted=new Set()
  for(const entry of receipts){
    shape(entry,['source','digest'])
    if(entry.source===old.graph&&isHash(entry.digest))trusted.add(entry.digest)
  }
  return async function propose(file){
    let stage='file'
    try{
      requireThat(file instanceof File&&file.size>0&&file.size<=12000&&/\.json$/i.test(file.name),'file')
      const bytes=await file.arrayBuffer()
      requireThat(bytes.byteLength===file.size,'file')
      const originalDigest=await digest(bytes)
      requireThat(trusted.has(originalDigest),'unregistered')
      stage='decode'
      const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)
      const recipe=parse(text)
      const {ids,options:o,applied}=recipe,key=o.picks[0]
      stage='resolve'
      const [{row,next}]=resolveRoles(old,active,recipe)
      const before=oldAnswer(old.api,row,key)
      requireThat(active.api.offer(next,0,key)==null&&!active.api.validatePicks(ids,o.picks),'already-addressable')
      const {engine,pattern}=before
      requireThat(applied.engine===engine&&applied.pattern===pattern,'answer-config')
      const available=next.available[0].some(x=>x.engine===engine&&['rule','dossier'].includes(x.mode)&&
        ['pass','confirm'].includes(x.proof?.decision)&&active.api.offer(next,0,x.key)?.engine===engine)
      requireThat(available,'family-absent')
      const target='~'+engine+'.'+pattern
      const proposed=active.api.offer(next,0,target)
      requireThat(proposed?.key===target&&proposed.mode==='custom'&&proposed.rule==='author-design'&&
        proposed.confidence==='manual'&&proposed.engine===engine&&proposed.pattern===pattern,'manual-option')
      stage='old-compile'
      const p=old.api.readRecipe(recipe)
      requireThat(p.status==='ready'&&p.selections[0]?.key===key&&same(p.config,applied)&&p.title===recipe.title,'old-config')
      const original=await old.assemble(old.api.compact(p))
      requireThat(serial(original.recipe)===text&&typeof original.html==='string'&&
        await digest(utf8.encode(original.html))===recipe.sha256,'old-export')
      stage='new-compile'
      const picks=[target,...o.picks.slice(1)]
      const request={version:1,ids:[...ids],options:{...o,picks}}
      const q=active.api.readRecipe(request)
      requireThat(q.status==='ready'&&q.selections[0]?.key===target&&q.coverage==='custom'&&
        q.selections[0].rule==='author-design'&&q.title===recipe.title&&same(applied,q.config)&&
        same(active.api.compact(q),request),'new-config')
      const pack=await active.assemble(request)
      requireThat(same(pack.recipe,{...recipe,options:request.options})&&pack.html===original.html,'new-export')
      const output=serial(pack.recipe),nextDigest=await digest(utf8.encode(output))
      const reread=active.api.readRecipe(JSON.parse(output))
      requireThat(same(reread.config,applied)&&same(active.api.compact(reread),request),'round-trip')
      // A proposal is inert. The host must keep the original download and obtain
      // a separate user choice before opening this as a new local project.
      return {status:'review',output,trace:{oldSource:old.graph,newSource:active.graph,originalDigest,
        nextDigest,htmlDigest:recipe.sha256,before:key,after:target},
        notice:'原补答将标为自己设计。游戏配置与离线页面相同，原补答记录保留在原文件中。'}
    }catch(e){
      return {status:'rejected',code:e?.message&&/^[a-z-]{1,40}$/.test(e.message)?e.message:stage}
    }
  }
}

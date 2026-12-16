// An editable highlight is a bounded list of game commands. Time is simulation
// time. A receiver recreates the entire prefix from scratch and never loads a
// serialized save state. Only the short window is played on the visible canvas.
export function takeKit(){
  const hz=60,limit=6*hz
  function unpack(kit,runs){
    const n=kit.valid(runs)
    if(!n)return null
    const bits=new Uint8Array(n)
    let pos=0
    for(const [mask,count] of runs){bits.fill(mask,pos,pos+count);pos+=count}
    return bits
  }
  function clean(kit,c,raw){
    if(!raw||!kit.supported(c)||Object.keys(raw).sort().join('|')!=='at|code|end|runs|v'||
      raw.v!==1||raw.code!==kit.tag(c)||typeof raw.end!=='string'||!/^[0-9a-f]{8}$/.test(raw.end))return null
    const count=kit.valid(raw.runs),at=raw.at
    if(!count||!Number.isSafeInteger(at)||at<0||at>=count||count-at>limit||
      !unpack(kit,raw.runs).subarray(at).some(Boolean))return null
    return {v:1,code:raw.code,at,runs:raw.runs.map(([m,n])=>[m,n]),end:raw.end}
  }
  function build(create,c,kit,bits,n){
    const scene=create({...c})
    for(let i=0;i<n;i++)scene.step(1/hz,kit.frame(bits[i]))
    return scene
  }
  // Clip prefixes can be empty or entirely neutral. Never relax the legacy
  // baton validator to allow these in ordinary progress-only attachments.
  function read(create,c,kit,raw){
    const file=clean(kit,c,raw)
    if(!file)return null
    const {at,code}=file,bits=unpack(kit,file.runs),count=bits.length-at
    function restore(offset){
      const index=at+offset
      const scene=build(create,c,kit,bits,index),s=scene.snapshot()
      const end=kit.hash(s)
      return {scene,s,end,count:index,point:{v:1,code,runs:kit.pack(bits,index),end}}
    }
    const start=()=>restore(0)
    const check=start(),before=check.s
    if(before.status!=='playing'||!Number.isInteger(before.score)||before.score<0||before.score>=before.target)return null
    let terminal=-1
    for(let i=at;i<bits.length;i++){
      check.scene.step(1/hz,kit.frame(bits[i]))
      if(terminal<0&&check.scene.snapshot().status!=='playing')terminal=i
    }
    const after=check.scene.snapshot()
    // A renderer may settle on the last tick of a 6-tick batch.
    if((terminal>=0&&bits.length-terminal>6)||kit.hash(after)!==file.end)return null
    const mask=t=>bits[at+t]||0
    function cursor(){
      let scene=check.scene,time=count
      return {seek(t){
        t=Math.max(0,Math.min(count,Math.floor(t)))
        if(t<time){scene=start().scene;time=0}
        while(time<t)scene.step(1/hz,kit.frame(mask(time++)))
        return scene
      }}
    }
    // Offset i is the gap just BEFORE command i. A terminal step can be
    // followed by render padding. Never let the padding become a starting point.
    const last=terminal<0?count-1:terminal-at
    function branch(offset){
      if(!Number.isSafeInteger(offset)||offset<0||offset>last)return null
      const r=restore(offset)
      if(r.s.status!=='playing'||r.s.score>=r.s.target)return null
      return {...r,offset,remaining:count-offset}
    }
    // Navigation shortcuts describe recorded input edges, not inferred merit.
    // Keep access to every other tick through the range control.
    const steps=[]
    for(let i=1;i<=last;i++){
      const m=mask(i),p=mask(i-1)
      if(!m||m===p)continue
      const changed=m&~p
      if(!changed)continue
      steps.push({at:i,mask:changed})
    }
    const actions=[]
    for(const e of steps.filter(x=>last-x.at>=10).reverse()){
      if(actions.every(x=>Math.abs(x.at-e.at)>=24))actions.unshift(e)
      if(actions.length===3)break
    }
    if(!actions.length&&steps.length)actions.push(steps[0])
    return {file,count,start,before,after,mask,cursor,branch,last,actions}
  }
  // This pass runs only on explicit inspection. Do not retain scene snapshots
  // during a live game, either on disk or in the recorder.
  function prepare(create,c,kit,record){
    if(!record||!kit.supported(c))return null
    const bits=unpack(kit,record.runs)
    if(!bits)return null
    const n=bits.length,scene=create({...c}),marks=[],floor=record.floor||0
    if(!Number.isInteger(floor)||floor<0||floor>=n)return null
    let last=scene.snapshot(),action=0
    for(let i=0;i<n;i++){
      scene.step(1/hz,kit.frame(bits[i]))
      if(i>=floor&&bits[i])action=i+1
      const s=scene.snapshot()
      const label=s.status!==last.status?(s.status==='won'?'过关':'收局'):
        s.score!==last.score?'进度 '+s.score+'/'+s.target:
        c.engine==='traverse'&&s.visited>last.visited?'蓝泉补给':
        Number.isFinite(s.hp)&&s.hp<last.hp?'险情':
        Number.isFinite(s.shield)&&s.shield!==last.shield?'护盾变化':
        Number.isFinite(s.coins)&&s.coins!==last.coins?'交易':
        Number.isFinite(s.goods)&&s.goods!==last.goods?'库存变化':''
      if(label&&action&&i-action<limit-1)marks.push({t:i+1,label})
      last=s
    }
    if(!action||kit.hash(last)!==record.end)return null
    // Include enough aftermath to see an impact. A decision can take just a
    // few ticks. In that case keep the complete visible run.
    const tail=Math.min(n,action+90),best=marks.at(-1)
    const until=best&&best.t>tail?Math.min(action+limit,n,best.t+18):tail
    function select(end=until,span=240){
      if(!Number.isSafeInteger(end)||end<1||end>n||!Number.isSafeInteger(span)||span<30||span>limit)return null
      let at=Math.max(floor,end-span)
      if(!bits.subarray(at,end).some(Boolean))at=Math.max(floor,end-limit)
      if(!bits.subarray(at,end).some(Boolean))return null
      const digest=end===n?record.end:kit.hash(build(create,c,kit,bits,end).snapshot())
      return read(create,c,kit,{v:1,code:kit.tag(c),at,runs:kit.pack(bits,end),end:digest})
    }
    function boundaries(end){
      let latest=Math.max(0,end-1)
      while(latest>0&&!bits[latest])latest--
      return [Math.max(floor,end-limit),Math.min(latest,Math.max(floor,end-30))]
    }
    const recent=marks.filter((m,i)=>i===marks.length-1||marks[i+1].t-m.t>18).slice(-4).map(m=>({...m,until:Math.min(n,m.t+18)}))
    return {select,boundaries,marks:recent,n,until,latest:tail,floor}
  }
  return {read,clean,prepare}
}

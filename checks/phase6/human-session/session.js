// Native classic script so the folder also runs directly under file:// without a server.
;(() => {
  'use strict'
  const check = value => { if (!value) throw Error('记录条件不满足') }
  const copy = x => JSON.parse(JSON.stringify(x))
  const labels = {
    activity: {move:'移动与闪避',explore:'探索与收集',puzzle:'推理与解谜',manage:'经营与调度',
      build:'整理与建造',rhythm:'节奏与时机',story:'剧情与选择',other:'其他，选项未覆盖'},
    priority: {play:'玩法规则',art:'画面氛围',feel:'操作手感',all:'三项同样重要',unsure:'暂时不确定'},
    pace: {calm:'慢慢尝试',brisk:'快速反应',mixed:'有松有紧',open:'都可以'},
    answer: {yes:'是',no:'否',unsure:'还不确定',skip:'不回答'},
    vote: {A:'A',B:'B',tie:'两版同样合适',neither:'都不选',unsure:'无法判断',skip:'不回答'},
    invalid: {missing:'未能完成体验',hint:'听到或看到提示',fault:'设备或操作异常',other:'其他流程问题'},
    status: {valid:'有效',invalid:'无效',withdrawn:'已撤回'},
    source: {synthetic:'内部合成演练',onsite:'获准现场 · 作者自填'}
  }
  const capacities = Object.freeze({demand:60,pair:12})
  const pick = (group, value) => {
    check(typeof value==='string' && Object.hasOwn(labels[group],value))
    return value
  }
  const validType = kind => check(typeof kind==='string' && Object.hasOwn(capacities,kind))
  function randomBelow(n) {
    let x
    const cut = Math.floor(4294967296/n)*n
    do { x=crypto.getRandomValues(new Uint32Array(1))[0] } while (x>=cut)
    return x%n
  }
  function shuffle(items) {
    for (let i=items.length-1; i>0; i--) {
      const j=randomBelow(i+1)
      ;[items[i],items[j]]=[items[j],items[i]]
    }
    return items
  }
  function schedule() {
    // 2 × 2 × 3 blocks. Balance the label, physical version and first choice position.
    const list=[]
    for (const order of ['AB','BA']) for (const packs of ['12','21']) {
      for (let k=0;k<3;k++) {
        const choices = k===0?'AB':k===1?'BA':(packs==='12'?'AB':'BA')
        list.push({order,packs,choices})
      }
    }
    return shuffle(list)
  }
  const count = (rows,fn) => rows.filter(fn).length
  function answers(rows,get,group='answer') {
    const values=rows.map(get).filter(x=>x!=null)
    const amounts=Object.fromEntries(Object.keys(labels[group]).map(k=>[k,count(values,x=>x===k)]))
    return {recorded:values.length,substantive:values.length-(amounts.skip||0)-(amounts.unsure||0),amounts}
  }
  const status = rows => Object.fromEntries(Object.keys(labels.status).map(k=>[k,count(rows,x=>x.status===k)]))
  const experience = (rows,get) => ({
    intent:answers(rows,r=>get(r)?.intent),replay:answers(rows,r=>get(r)?.replay)
  })
  const byPack = (r,p) => r.plan.order[r.plan.packs.indexOf(p)]
  const winner = r => ['A','B'].includes(r.vote)?r.plan.packs[r.plan.order.indexOf(r.vote)]:r.vote
  const isValid=r=>r.status==='valid'
  const leftPack = p=>p.packs[p.order.indexOf(p.choices[0])]
  const balance = plans => ({
    AB:count(plans,x=>x.order==='AB'),BA:count(plans,x=>x.order==='BA'),
    pack1First:count(plans,x=>x.packs==='12'),pack2First:count(plans,x=>x.packs==='21'),
    choiceAFirst:count(plans,x=>x.choices==='AB'),choiceBFirst:count(plans,x=>x.choices==='BA'),
    pack1Left:count(plans,x=>leftPack(x)==='1'),pack2Left:count(plans,x=>leftPack(x)==='2')
  })
  function summary(rows,plans,source) {
    const types={}
    for(const kind of Object.keys(capacities)) {
      const all=rows.filter(x=>x.kind===kind)
      const ok=all.filter(isValid)
      types[kind]={target:capacities[kind],used:all.length,...status(all),
        swap:answers(ok,x=>x.swap)}
      if(kind==='demand') {
        Object.assign(types[kind],{played:count(ok,x=>x.played),...experience(ok,x=>x.review),
          activity:answers(ok,x=>x.activity,'activity'),priority:answers(ok,x=>x.priority,'priority'),
          pace:answers(ok,x=>x.pace,'pace')})
      } else {
        const packVotes=Object.fromEntries(['1','2','tie','neither','unsure','skip'].map(k=>[k,count(ok,x=>winner(x)===k)]))
        Object.assign(types[kind],{votes:answers(ok,x=>x.vote,'vote'),packVotes,
          pack1:experience(ok,x=>x.reviews[byPack(x,'1')]),pack2:experience(ok,x=>x.reviews[byPack(x,'2')]),
          balance:{planned:balance(plans),used:balance(plans.slice(0,all.length)),valid:balance(ok.map(x=>x.plan))}})
      }
    }
    const usable=types.demand.valid+types.pair.valid
    const feedback=[types.demand.intent,types.demand.replay,types.demand.swap,types.pair.votes,
      types.pair.pack1.intent,types.pair.pack1.replay,types.pair.pack2.intent,types.pair.pack2.replay,types.pair.swap]
    return {source,humanFeedback:source==='onsite'&&usable&&feedback.some(x=>x.substantive>0)?'reported':'unknown',
      uniqueAuthors:'unknown',...types}
  }
  function create(source='synthetic',approved=false) {
    check(source==='synthetic'||(source==='onsite'&&approved===true))
    const plans=schedule(),rows=[]
    let stage='desk',cur=null
    const ensure = s => check(stage===s)
    const listing=kind=>rows.filter(r=>r.kind===kind)
    function next(kind) {
      validType(kind)
      const i=listing(kind).length
      check(i<capacities[kind])
      return {kind,slot:(kind==='pair'?'P':'D')+String(i+1).padStart(2,'0'),
        ...(kind==='pair'?{plan:copy(plans[i])}:{})}
    }
    // Never return physical version labels or the next assignment on an author screen.
    function screen() {
      const out={source,stage}
      if (stage==='desk') {
        out.summary=summary(rows,plans,source)
        out.slots=rows.map(({kind,slot,status})=>({kind,slot,status}))
      } else {
        out.kind=cur.kind
        if (stage==='host') Object.assign(out,copy(cur))
        if (stage==='play'||stage==='review') {
          out.version=cur.kind==='pair'?cur.plan.order[Object.keys(cur.reviews).length]:'single'
          out.position=cur.kind==='pair'?Object.keys(cur.reviews).length+1:1
        }
        if (stage==='choice') out.choices=cur.plan.choices
        if (stage==='receipt') out.slot=cur.slot
      }
      return out
    }
    function desk(){cur=null;stage='desk'}
    function start(kind) {
      ensure('desk');cur=next(kind);stage='host'
    }
    function hand(){ensure('host');stage='consent'}
    function decline() {check(['host','consent'].includes(stage));desk()}
    function consent(yes) {
      ensure('consent');check(yes===true)
      cur.consent=true
      if(cur.kind==='pair'){cur.reviews={};stage='play'}
      else stage='request'
    }
    function request(activity,priority,pace) {
      ensure('request')
      Object.assign(cur,{activity:pick('activity',activity),priority:pick('priority',priority),pace:pick('pace',pace)})
      stage='play'
    }
    function played(yes) {
      ensure('play')
      if(yes===true) { if(cur.kind==='demand')cur.played=true; stage='review' }
      else {check(cur.kind==='demand'&&yes===false);cur.played=false;stage='swap'}
    }
    function review(intent,replay) {
      ensure('review')
      const answer={intent:pick('answer',intent),replay:pick('answer',replay)}
      if (cur.kind==='demand') { cur.review=answer;stage='swap' }
      else {
        const label=screen().version
        cur.reviews[label]=answer
        stage=Object.keys(cur.reviews).length===2?'choice':'play'
      }
    }
    function vote(value) {ensure('choice');cur.vote=pick('vote',value);stage='swap'}
    function finish(value) {
      ensure('swap')
      cur.swap=pick('answer',value)
      rows.push({...cur,status:'valid'})
      cur={kind:cur.kind,slot:cur.slot};stage='receipt'
    }
    function close(){ensure('receipt');desk()}
    // Replacing an entry drops the original review, demand, vote and consent. The slot is spent.
    function voidEntry(why,slot=null) {
      const status=why==='withdrawn'?'withdrawn':'invalid'
      const fields=status==='withdrawn'?{status}:{status,reason:pick('invalid',why)}
      if(stage==='desk'||stage==='receipt') {
        const key=stage==='desk'?slot:cur.slot
        const index=rows.findIndex(x=>x.slot===key)
        check(index>=0)
        const r=rows[index]
        check(r.status==='valid'||(r.status==='invalid'&&status==='withdrawn'))
        rows[index]={kind:r.kind,slot:r.slot,...fields}
      } else {
        check(cur?.consent===true&&['request','play','review','choice','swap'].includes(stage))
        rows.push({kind:cur.kind,slot:cur.slot,...fields})
      }
      desk()
    }
    function exportData() {
      ensure('desk')
      check(rows.length>0)
      return copy({schema:'zaochang-anonymous-author/1',source,sourceNote:labels.source[source],
        synthetic:source==='synthetic',countsAsOnsite:source==='onsite',
        basis:source==='onsite'?'host-declared-permission-and-explicit-author-consent':'practice-only',
        evidence:'self-report-no-telemetry',questions:{intent:'保留原意',replay:'愿意再玩',swap:'以后允许调整分工'},
        legend:labels,summary:summary(rows,plans,source),rows})
    }
    function examples(){
      ensure('desk');check(source==='synthetic'&&rows.length===0)
      const example=(kind)=>{start(kind);hand();consent(true)}
      example('demand');request('story','play','calm');played(true);review('yes','no');finish('unsure');close()
      example('demand');request('explore','art','open');played(false);finish('no');close()
      example('pair');played(true);review('yes','no');played(true);review('no','yes');vote('neither');finish('no');close()
      example('pair');voidEntry('hint')
      example('pair');voidEntry('withdrawn')
    }
    return Object.freeze({screen,start,hand,decline,consent,request,played,review,vote,finish,close,voidEntry,exportData,examples})
  }
  Object.defineProperty(globalThis,'SessionKit',{value:Object.freeze({create,labels:copy(labels)})})
})()

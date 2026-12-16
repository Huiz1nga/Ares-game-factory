// Single-file decorator. The underlying scene owns motion, options, timing and endings.
// Opt in via withConsequence(createScene)(config). Passing false preserves the old factory.
export function withConsequence(createScene, enabled=true) {
  if(typeof createScene!=='function'||typeof enabled!=='boolean')throw new TypeError('需要场景工厂和布尔开关')
  if(!enabled)return createScene
  return function createVariant(config){
    const story=config?.engine==='story'
    if(config?.pattern!=='sweep'||(!story&&config?.engine!=='quest'))
      throw new RangeError('连选券仅适配 story.sweep 和 quest.sweep')
    const game=createScene(config)
    const choosing=story?'choice':'contract'
    const change=story?'换人':'换单'
    const repeat=story?'连选同伴':'连做同类'
    let last, balance, ledger, muted, rejected, shake, frame, preview

    function identity(o) {
      if(story){
        if(o.actor!==0&&o.actor!==1)throw new Error('缺同行者身份')
        return o.actor
      }
      if(!['fruit','star'].includes(o.kind))throw new Error('缺委托种类')
      return o.kind
    }
    function validate(s){
      if(!Array.isArray(s.history)||!Array.isArray(s.options)||s.options.length!==2 ||
        identity(s.options[0])===identity(s.options[1])||![0,1].includes(s.selected)||
        !Number.isInteger(s.held) || (story&&(!Array.isArray(s.people)||s.people.length!==2||
        s.options.some(o=>typeof o.warning!=='string'))))throw new Error('场景缺少决策字段')
    }
    function begin(){
      frame=game.snapshot()
      if(frame.status!=='playing'||frame.phase!==choosing||frame.history?.length!==0)
        throw new Error('需从第一幕开始')
      validate(frame)
      last=null;preview=null;balance=1;ledger=[];muted=false;rejected=0;shake=0
    }
    begin()
    function reset(){game.reset();begin()}

    // Keys follow people or contract types, never card positions, screen side or prose.
    function terms(s){
      if(s.phase!==choosing||s.status!=='playing')return []
      validate(s)
      return s.options.map((o,i)=>{
        const key=identity(o)
        const name=story?s.people[key]:o.label
        const same=last?.key===key
        // If changing sides would end the voyage, never seal the only safe choice.
        const mercy=Boolean(story&&same&&!balance&&!o.warning&&s.options[1-i].warning)
        const cost=Number(same&&!mercy)
        const gain=Number(!same&&!balance)
        const allowed=balance>=cost
        const label=!last?'首选免费':mercy?'救急免券':!allowed?'缺券 · 锁定':
          cost?'连选 −1 券':gain?change+' +1 券':change+' 免费'
        return {key,name,cost,gain,allowed,mercy,label}
      })
    }
    function commit(t){
      if(!t?.allowed)throw new Error('不接受未授权的连选')
      const before=balance
      balance+=t.gain-t.cost
      last={key:t.key,name:t.name}
      ledger.push({...last,before,after:balance,cost:t.cost,gain:t.gain,mercy:t.mercy})
      shake=0
    }
    function step(dt,input={}){
      if(frame.status!=='playing'||!(dt>0)||!Number.isFinite(dt))return
      const s=frame,actions=terms(s)
      if(!input.action)muted=false
      shake=Math.max(0,shake-dt)
      // Only a new confirm edge may be rejected. Direction and confirm may arrive
      // together. Blocking just the action keeps the native focus and repeat timings.
      if(actions.length&&input.action&&!muted&&!(s.held&4)&&!s.confirming){
        const l=!!(input.left||story&&input.up),r=!!(input.right||story&&input.down)
        const dirs=Number(l)+2*Number(r)
        const index=l!==r&&(!story||(dirs&~s.held))?Number(r):s.selected
        if(!actions[index].allowed){muted=true;shake=.75;rejected++}
      }
      game.step(dt,muted?{...input,action:false}:input)
      frame=game.snapshot()
      if(story){
        if(s.phase==='choice'&&frame.phase==='reply'){
          preview=actions.find(x=>x.key===frame.actor)
          if(!preview?.allowed)throw new Error('预览选择与本幕不一致')
        }
        if(s.phase==='reply'&&frame.phase!=='reply'){
          if(frame.history.length===s.history.length+1){
            if(preview?.key!==frame.history.at(-1).actor)throw new Error('交付对象变动')
            commit(preview)
          }
          preview=null // Backing out costs a native revision but no stamp.
        }
      }else if(s.phase==='contract'&&frame.phase==='run'){
        commit(actions.find(t=>t.key===frame.mission.decision))
      }
    }
    function snapshot(){
      const s=game.snapshot()
      const entries=terms(s)
      if(entries.length){
        const t=entries[s.selected]
        s.options=s.options.map((o,i)=>({...o,consequence:{...entries[i]}}))
        if(!s.confirming&&!s.cancelled){
          const side=s.selected?'向左':'向右'
          s.hint=!last?'左右选，确认。'+repeat+'花券':
            !t.allowed?'券用完了，'+side+change+'补券':
            t.mercy?'另一边有险，本次免券':
            (story?'上次帮':'上单')+last.name+' · '+t.label
          if(story&&t.allowed&&s.options[s.selected].warning)s.hint='有风险，'+s.options[s.selected].warning
        }
      }else if(story&&s.phase==='reply'&&preview&&!s.confirming&&!s.ending){
        s.hint=s.selected===0?(s.revisions?'改口不计券':'改口已用完，向右继续'):
          preview.cost?(s.revisions?'确认用 1 券，改口不扣':'确认用 1 券'):preview.gain?'确认补 1 券':'确认继续，不扣券'
      }
      return {...s,consequence:{balance,last:last&&{...last},entries,preview:preview&&{...preview},
        ledger:ledger.map(e=>({...e})),rejected,notice:shake>0}}
    }

    function draw(c){
      game.draw(c)
      const s=frame,entries=terms(s)
      if(!entries.length)return
      // The two original option rectangles, status, names and touch targets are unchanged.
      const box=(x,y,w,h,r,fill,border)=>{
        c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
        if(border){c.lineWidth=2;c.strokeStyle=border;c.stroke()}
      }
      const text=(t,x,y,size,color,width)=>{
        c.font='700 '+size+'px "Microsoft YaHei UI","PingFang SC",sans-serif'
        c.fillStyle=color;c.fillText(t,x,y,width)
      }
      c.save()
      try{
        c.textAlign='center';c.textBaseline='middle'
        const gold='#ffe495',cream='#fff9e8',mint='#a7f4ce'
        box(26,15,908,65,24,'#102139f7','#749797')
        box(39,24,144,47,11,balance?gold:'#c0ccdb')
        // Perforated ticket silhouette.
        for(const x of [39,183]){
          c.beginPath();c.arc(x,47,6,0,Math.PI*2);c.fillStyle='#102139';c.fill()
        }
        text('券 × '+balance,111,48,33,'#1a3040',119)
        if(!last){
          text(repeat+'花 1 券，'+change+'补满',555,48,34,cream,704)
        }else{
          for(let i=0;i<2;i++){
            const item=entries[i],selected=i===s.selected
            const x=196+i*365
            const shakeX=!item.allowed&&shake>0?Math.sin(shake*45)*shake*5:0
            const color=!item.allowed?'#ffb49a':item.cost?gold:mint
            box(x+shakeX,23,356,49,16,selected?color:'#22374f',selected?cream:null)
            text((i?'右  ':'左  ')+item.label,x+178+shakeX,49,32,selected?'#12243a':color,323)
            if(!item.allowed){
              // A second cue sits on the disabled option, away from its text.
              const cx=78+466*i,cy=story?467:452
              box(cx-23,cy-25,46,51,13,'#552436','#ffae97')
              c.lineWidth=4;c.beginPath();c.arc(cx,cy-4,10,Math.PI,Math.PI*2);c.strokeStyle=cream;c.stroke()
              box(cx-13,cy-4,26,18,4,cream)
              box(cx-2,cy,4,9,2,'#552436')
            }
          }
        }
      }finally{c.restore()}
    }
    return {step,draw,snapshot,reset}
  }
}


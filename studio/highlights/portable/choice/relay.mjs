// Manual-only cooperative rules. The workbench and its one-file exports run
// this same function. The preview has separate actors and never plays the round
// on the recipient's behalf, even when resuming at a partially completed light.
export function relayChoices(choice){
  const {fork,goals}=choice
  const list=goals.list
  const instructions={
    pulse:['两人连中两桨，点亮一盏灯','白箭头进绿区时按一下划桨。换人后再按一次，等桨落下才算。'],
    sweep:['两人互相开桥，一起走到灯亭','先站到发光的踏板上，换同伴过桥。两个人都要到终点。'],
    switch:['在渡口交灯，再把灯送回亭','把两人移到同一个有数字的渡口，按交灯。记得留够回程路钱。']
  }
  goals.list=options=>list(options).map(g=>{
    if(g.key!=='next')return g
    const [title,hint]=instructions[options.c.pattern]
    const wait=options.turn.initial
    if(options.c.pattern==='pulse'&&wait.streak===1)return {...g,title:'再接一桨，和搭档一起点灯',hint:'守住上一桨。白箭头进绿区时按一下划桨，等桨落下。'}
    if(options.c.pattern==='switch'&&wait.handed)return {...g,title:'把接到的灯送回亭',hint:'灯在手上了。沿原路往灯亭走，留意路钱。'}
    return {...g,title,hint}
  })
  function preview(create,c,kit,lead){
    const scene=fork.roll(create({...c}),lead),frames=[]
    const snapshot=()=>scene.snapshot()
    const first=snapshot(),score=first.score
    if(first.phase!=='play'||first.status!=='playing'||first.pending||first.move||first.transfer||first.queued)return null
    function send(mask,ticks=1){
      const input=fork.frame(mask)
      for(let i=0;i<ticks&&frames.length<510;i++){
        scene.step(1/60,input);frames.push(mask)
      }
    }
    let pivot=-1,alternate=0,question,labels
    send(0,first.tick?1:10)
    if(c.pattern==='pulse'){
      // Aim the displayed landing marker, which already accounts for wind-up.
      // Observe the rule's actual landing, never the press or a guessed delay.
      for(let i=0;i<460;i++){
        const s=snapshot()
        if(s.score>score||s.status!=='playing'||s.misses!==first.misses)break
        if(!s.pending&&!s.held&&Math.abs(s.landing-s.center)<.019){
          if(s.streak===1){
            pivot=frames.length;alternate=s.rest?8:0
            question='已经划中一桨，这一拍怎么接？'
            labels=['再划一桨',s.rest?'换手休息':'等一拍']
          }
          send(16)
        }else send(0)
      }
    }else{
      const a=first.leader,b=1-a
      const tap=(k,n)=>{send(k);send(0,n)}
      function walk(id,to){
        if(snapshot().active!==id)tap(id?8:4,6)
        for(let j=0;j<6;j++){
          const s=snapshot(),x=s.actors[id].col
          if(x===to)return true
          if(s.active!==id||s.phase!=='play'||s.status!=='playing')return false
          const direction=x<to?2:1
          if(to===first.finish&&Math.abs(x-to)===1&&pivot<0){
            pivot=frames.length;question='离灯亭还差一步，你往哪边走？'
            alternate=direction===2?1:2;labels=direction===2?['向右走','向左走']:['向左走','向右走']
          }
          tap(direction,s.travel+2)
          if(snapshot().actors[id].col===x)return false
        }
        return false
      }
      if(c.pattern==='sweep'){
        if(!first.latched[b]&&!walk(a,first.plates[a]))return null
        if(!first.latched[a]){
          if(snapshot().active===a&&snapshot().actors[b].col!==first.plates[b]){
            pivot=frames.length;question='踩住踏板后，谁先过桥？'
            labels=['换同伴先走','自己继续走']
          }
          if(!walk(b,first.plates[b]))return null
        }
        if(!walk(a,first.finish)||!walk(b,first.finish))return null
      }else{
        if(!first.handed){
          // All tolls and both routes are visible. Include the return journey.
          const fare=(id,x,y)=>first.roads[id].slice(Math.min(x,y),Math.max(x,y)).reduce((n,v)=>n+v,0)
          const cost=k=>first.fares[k]+fare(a,first.actors[a].col,k)+fare(b,first.actors[b].col,k)+fare(b,k,first.finish)
          const dock=[1,2,3].sort((x,y)=>cost(x)-cost(y))[0]
          if(cost(dock)>first.energy||!walk(a,dock)||!walk(b,dock)||!snapshot().canPass)return null
          pivot=frames.length;question='两人在渡口碰头，回程前做什么？'
          labels=['先交灯再回亭','直接回亭'];tap(16,26)
        }
        if(!walk(b,first.finish))return null
      }
    }
    if(pivot<0||snapshot().score!==score+1)return null
    send(0,12)
    const other=frames.slice();other[pivot]=alternate
    const flip=(c.seed+first.tick)%2
    const pair=(flip?[other,frames]:[frames,other]).map(fork.pack)
    const t=fork.check(create,c,[lead,...pair],kit)
    if(!t||!t.impact.changed.includes('进度')||lead.length&&!t.point)return null
    return Object.assign(t,{kind:'computed',here:!!lead.length,id:null,question,labels:flip?labels.reverse():labels})
  }
  fork.pick=(create,c,kit,data,raw=null)=>{
    if(c.engine!=='relay'||!kit.supported(c))return null
    if(raw){
      const restored=kit.open(create,c,raw)
      if(!restored)return null
      const fromHere=preview(create,c,kit,restored.point.runs)
      if(fromHere)return fromHere
    }
    // A scene awaiting a transfer or an unavoidable score has no fair question.
    // A fresh comparison is explicitly labelled as such. No ticket for that point.
    return preview(create,c,kit,[])
  }
  return choice
}

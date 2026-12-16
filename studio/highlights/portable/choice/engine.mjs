// Small playback primitive shared verbatim by the workbench and a single portable.
// Only our bundled controls (never strings or scripts supplied by a visitor) form the two continuations.
// A saved point supplies a prefix, and only if the game can reconstruct it from inputs.
export function forkKit(){
  const frame=mask=>({left:!!(mask&1),right:!!(mask&2),up:!!(mask&4),down:!!(mask&8),action:!!(mask&16)})
  const count=runs=>runs.reduce((n,p)=>n+p[1],0)
  function roll(scene,runs){
    for(const [k,n] of runs){
      const m=frame(k)
      for(let f=0;f<n;f++)scene.step(1/60,m)
    }
    return scene
  }
  function pack(frames){
    const out=[]
    for(const m of frames){
      if(m===out.at(-1)?.[0])out.at(-1)[1]++
      else out.push([m,1])
    }
    return out
  }
  const unpack=runs=>runs.flatMap(([m,n])=>Array(n).fill(m))
  const legal=(runs,max)=>Array.isArray(runs)&&runs.length<=max&&runs.every(v=>Array.isArray(v)&&v.length===2&&
    Number.isInteger(v[0])&&v[0]>=0&&v[0]<=31&&(v[0]&3)!==3&&(v[0]&12)!==12&&Number.isInteger(v[1])&&v[1]>0&&v[1]<=max)&&count(runs)<=max
  // Compare *expanded* ticks, not the positions of compressed runs.
  function difference(a,b){
    if(!legal(a,540)||!legal(b,540)||count(a)!==count(b))return null
    const x=unpack(a),y=unpack(b)
    let from=-1,end=-1
    for(let i=0;i<x.length;i++)if(x[i]!==y[i]){
      if(from<0)from=i
      else if(i!==end)return null
      end=i+1
    }
    return from<0?null:{from,end,masks:[x[from],y[from]],length:x.length}
  }
  // Endpoints must disagree in the rules, never just position, focus, animation, or time.
  function marks(c,s){
    const data={}
    if(s.status!=='playing')data['结果']=s.status==='won'?'通关':'本局结束'
    data['进度']=s.score+'/'+s.target
    const add=(name,n)=>{if(Number.isInteger(n))data[name]=n}
    add('余心',s.hp??s.lives??s.hearts)
    switch(c.engine){
      case 'story':
        add('灯油',s.stock?.oil);add('绳子',s.stock?.rope)
        add('阿柚',s.stock?.fox);add('小砚',s.stock?.owl);add('线索',s.clues);break
      case 'promise':add('灯油',s.bag);add('人情',s.favor);add('余时',s.time);break
      case 'workshop':add('钱币',s.coins);add('成品',s.goods);add('原料',s.raw);add('等级',s.level);break
      case 'settle':add('资金',s.funds);add('居民',s.population);add('产出',s.output);add('供电',s.power);break
      case 'survive':add('护盾',s.shield);add('拿盾',s.gold);add('提速',s.wind);break
      case 'traverse':add('点亮',s.visited?.length);break
      case 'idle':add('钱币',s.coins);add('矿石',s.ore);add('晶石',s.crystals);break
      case 'tactics':add('照亮',s.lit);add('失守',s.lost);break
      case 'quest':if(s.active?.length)data['同伴']=s.active.map(x=>x.name).join('、');add('技能',s.charges);add('星星',s.stars);add('果实',s.fruits);add('体力',s.stamina);add('经验',s.experience);break
      case 'deck':
        if(s.last?.event==='swap'||s.last?.event==='add'){
          data['换入']=s.last.name
          data['换走']=s.last.removed||'未移除旧牌'
        }
        add('灯光',s.light);add('能量',s.energy);add('连锁',s.chain);break
      case 'aim':add('剩余',s.remaining);add('拍空',s.misses);break
      case 'duel':add('蓄力',s.charge);add('连击',s.combo);add('完美',s.perfects);break
      case 'pulse':add('命中',s.hits);add('失误',s.misses);break
      case 'stealth':add('警报',s.alarm);break
      case 'circuit':add('通电格',s.tiles.filter(t=>!t.source&&t.power).length);break
      case 'construct':add('材料',s.stock);add('连通',s.connected);break
      case 'expedition':add('带货',s.load);add('救援',s.rescues);break
      case 'dispatch':add('送达',s.used);add('错过',s.misses);break
      case 'deduce':add('失误',s.errors);break
      case 'fly':add('错过',s.misses);break
      case 'merge':
        if(c.pattern==='switch')add('升级果实',s.board.filter(x=>x>5&&x<11).length)
        else add('消除',s.cleared)
        break
    }
    return data
  }
  function contrast(c,a,b){
    const values=[marks(c,a),marks(c,b)]
    if(!!values[0]['结果']!==!!values[1]['结果'])for(const row of values)row['结果']||='进行中'
    const changed=Object.keys(values[0]).filter(k=>Object.hasOwn(values[1],k)&&values[0][k]!==values[1][k])
    if(!changed.length)return null
    return {changed,values,summary:values.map(row=>changed.slice(0,2).map(k=>k==='结果'?row[k]:k+' '+row[k]).join(' · '))}
  }
  const directional=['','向左','向右','','向上','左上','右上','','向下','左下','右下']
  function label(c,mask,ticks){
    if(!mask)return ['story','deduce','roster','promise','workshop','settle','tactics','deck','collect','circuit','construct','idle','merge','dispatch'].includes(c.engine)?'保持原选':'这一拍不按'
    const action=({drive:'加速',jump:'起跳',fly:'加速',traverse:'冲刺',survive:'闪避',duel:'回弹',
      pulse:'踩拍',aim:'拍摄',stealth:'投信',logic:'撤销',sport:c.pattern==='switch'?'回击':'蓄力',roster:'出场',
      construct:'搭拆',expedition:'采集',quest:'行动'})[c.engine]||'确认'
    const dir=directional[mask&15]||''
    return (ticks>=16&&!dir?'按住':'')+dir+(mask&16?(dir?'＋':'')+action:'')
  }
  function question(c){
    return ({
      drive:'下一道门，怎么过弯？',fly:'飞到环前，往哪儿修正？',jump:'这次跳台，怎么起跳？',
      traverse:'下一个弯，怎么点亮营灯？',survive:'影兽追上来，往哪走？',story:'这封信，你会怎么送？',
      promise:'要把什么留给下一封信？',roster:'这一轮，派谁出场？',workshop:'订单在等，先去哪一站？',
      quest:'这次委托，先做哪一步？',deduce:'看完线索，怎么选？',duel:'看准提示，这一拍怎么办？',
      pulse:'跟着拍点，什么时候按？',construct:'下一格，建在哪里？',tactics:'下一手，怎么守住家门？',
      deck:'同一手牌，怎么出？',aim:'目标在动，怎么拍？',stealth:'去信箱的路，怎么走？',
      idle:'攒够材料，先投哪里？',settle:'手里的资金，怎么花？',logic:'下一个机关，往哪走？',
      collect:'下一件，拿哪一个？',merge:'下一格，怎么连？',circuit:'怎么接通下一段光路？',
      dispatch:'下一趟，派谁去？',expedition:'这趟出海，先取哪边？',sport:'这一次，往哪边发力？'
    })[c.engine]||'下一步，你会怎么选？'
  }
  function check(create,c,tape,kit,extra=null){
    if(!Array.isArray(tape)||tape.length!==3)return null
    const [lead,a,b]=tape,d=difference(a,b)
    if(!d||!legal(lead,3600)||count(lead)+d.length>3600)return null
    const at=()=>roll(create({...c}),lead),start=at(),initial=start.snapshot()
    if(initial.status!=='playing')return null
    const pair=[roll(start,a).snapshot(),roll(at(),b).snapshot()]
    const impact=contrast(c,...pair)
    if(!impact)return null
    const labels=extra?.choices.map(q=>q.label)??d.masks.map(m=>label(c,m,d.end-d.from))
    if(!labels.every(Boolean)||labels[0]===labels[1])return null
    // Do not imply that the player solved a preview. Entering always replays to the original cut.
    const point=lead.length&&kit?.seal(create,c,lead)||null
    return {tape,at,d,point,initial,pair,impact,labels,question:extra?.question||question(c),extra}
  }
  // For common decisions, use the current visible offer, lane or note, including
  // a recipient's own starting point. This is a short preview, never an autoplay solver.
  function natural(create,c,kit,start){
    const at=()=>roll(create({...c}),start)
    const scene=at(),s=scene.snapshot()
    if(s.status!=='playing')return null
    const normalize=r=>pack(unpack(r.filter(v=>v[1]>0)))
    function test(a,b,prompt,labels){
      const p=check(create,c,[start,normalize(a),normalize(b)],kit)
      if(!p)return null
      if(prompt)p.question=prompt
      if(labels?.every(Boolean)&&labels[0]!==labels[1])p.labels=labels
      return p
    }
    const lead=[[0,24]],tap=[[16,3],[0,35]]
    const choose=(m,after=tap)=>[...lead,[m,3],[0,22],...after]
    const sides=(after,question,labels)=>test(choose(1,after),choose(2,after),question,labels)
    const two=s.options?.length===2&&s.options.map(x=>x.label)
    switch(c.engine){
      case 'fly':{
        // A single tilt towards the visible hoop versus an equally long
        // counter-tilt. Release at the same instant, with no assist after it.
        if(!s.gate||s.aligned||s.distance<24)break
        const coast=Math.max(8,Math.min(30,Math.floor(15*s.distance/s.speed)))
        const seen=roll(scene,[[0,coast]]).snapshot()
        if(!seen.gate||seen.gateIndex!==s.gateIndex)break
        const lag={flow:.095,snap:.05,weight:.35}[c.feel]
        const dx=seen.dx-seen.vx*lag,dy=seen.dy-seen.vy*lag
        const mx=dx>0?2:1,my=dy>0?4:8
        const choices=Math.abs(dy)<.43*Math.abs(dx)?[mx,mx|my]:[mx|my,my,mx]
        const wait=Math.ceil(60*seen.distance/seen.speed)+20
        if(wait+coast>530)break
        const cruise={flow:[17,12.5],snap:[22,16],weight:[19,14]}[c.feel]
        for(const side of choices){
          const opposite=side^((side&3?3:0)|(side&12?12:0))
          const projected=((side&3?Math.abs(dx)/cruise[0]:0)+(side&12?Math.abs(dy)/cruise[1]:0))/(side&3&&side&12?Math.SQRT2:1)
          for(const ratio of [1,.76,1.2]){
            const n=Math.max(8,Math.min(wait-19,Math.round(60*projected*ratio)))
            const steer=m=>[[0,coast],[m,n],[0,wait-n]]
            const arms=[side,opposite].sort((a,b)=>a-b)
            const q=test(steer(arms[0]),steer(arms[1]),'穿环前这一下，往哪边带？',arms.map(m=>directional[m]+'带一下'))
            if(q&&q.pair[0].score!==q.pair[1].score)return q
          }
        }
        break
      }
      case 'drive':
      case 'traverse':{
        // Approach one *visible* landmark with a disposable scene. Old takes from
        // a different bend can miss on both sides, even if the route is playable.
        // Never steer the live game. Check the proposed edit with two fresh copies.
        const driving=c.engine==='drive',path=[]
        let v=s,mask=0,brake=-1
        while(v.status==='playing'&&v.score===s.score&&path.length<460){
          if(driving){
            if(path.length%6===0){
              const lag={snap:.24,flow:.30,weight:.40}[c.feel]
              const aim=v.curvature*v.speed*v.speed*lag-1.8*v.offset-v.lateralSpeed-v.speed*v.steering*(lag*.38-.012)
              mask=Math.abs(aim)<.75?0:aim<0?1:2
            }
          }else{
            if(!v.next)break
            const {near,goal}=v.next
            const mid=v.z<near.z-.1
            const target=mid?near:goal,dx=target.x-v.x,dz=target.z-v.z
            mask=(Math.abs(dx)>.41*Math.abs(dz)?dx<0?1:2:0)|(Math.abs(dz)>.41*Math.abs(dx)?dz<0?8:4:0)
            if(!mid&&Math.hypot(dx,dz)<.68){
              if(brake<0)brake=path.length
              mask=0
            }
          }
          path.push(mask)
          scene.step(1/60,frame(mask));v=scene.snapshot()
        }
        if(v.score<=s.score||v.status==='lost')break
        const N=path.length,base=start.length?0:Math.max(0,N-(driving?142:118))
        const head=start.length?start:pack(path.slice(0,base))
        if(!start.length&&base&&!kit.seal(create,c,head,36))break
        // A single changed interval. Place a short common approach on screen
        // before the choice. A tick of horizontal drift is never a result.
        function compare(first,a,b,question,labels){
          const q=check(create,c,[head,pack(a.slice(base)),pack(b.slice(base))],kit)
          if(!q||!q.point&&head.length||q.d.from!==first-base||q.pair[0].score===q.pair[1].score)return null
          if(!q.pair.some(x=>x.status!=='lost'&&x.score>s.score))return null
          q.labels=labels;q.question=question
          return q
        }
        if(driving){
          for(const ticks of [96,80,115,63]){
            const at=N-ticks
            if(at-base<12)continue
            // Same coast afterwards. At least one direction must actually clear the gate.
            for(const held of [36,23,52,14]){
              const arm=m=>path.slice(0,at).concat(Array(held).fill(m),Array(ticks-held+18).fill(0))
              for(const [a,b] of [[1,2],[1,0],[0,2]]){
                const q=compare(at,arm(a),arm(b),'看出口的旗门，怎么收方向？',
                   [a,b].map(m=>m?directional[m]+'带一下':'松手回正'))
                if(q)return q
              }
            }
          }
        }else if(brake>base+12&&path[brake-1]){
          const push=path[brake-1],stop=path.slice(0,brake)
          const straight=m=>stop.concat(Array(53).fill(m),Array(46).fill(0))
          const q=compare(brake,straight(0),straight(push),'到了灯圈边，什么时候松手？',
            ['现在松手','再走一段'])
          if(q)return q
        }
        break
      }
      case 'story':
        if(two&&s.phase==='choice')return sides([[16,3],[0,49],[16,3],[0,20]],s.prompt,two)
        break
      case 'quest':
        if(two&&['recruit','contract','supply'].includes(s.phase))
          return sides([[16,3],[0,35]],{recruit:'这一次，邀请谁同行？',contract:'这趟出门，接哪份委托？',supply:'出发前，先准备什么？'}[s.phase],two)
        break
      case 'promise':
        if(s.phase==='pledge'&&two)return sides([[16,3],[0,30]],'留着灯油，还是换个人情？',two)
        break
      case 'duel':
        if(s.phase==='cue'&&s.remaining>18&&s.remaining<162){
          const n=Math.min(22,s.remaining-17),take=k=>[[0,n],[k,4],[0,s.remaining-n+15]]
          return test(take(1),take(2),'下一拍，跳到哪一边？',['跳向左边','跳向右边'])
        }
        break
      case 'pulse':{
        const t=s.next,wait=t?.ticksUntil-1
        if(!(wait>=8&&wait<210))break
        const n=Math.max(2,t.end-t.start),remain=Math.max(16,s.lateTicks+8)
        if(c.pattern==='switch')return test([[0,wait],[1,n],[0,remain]],[[0,wait],[2,n],[0,remain]],'星点进圈，按哪一边？',['按左边','按右边'])
        const alt=c.pattern==='sweep'?Math.max(3,Math.floor(n/2)):0
        return test([[0,wait],[16,n],[0,remain]],[[0,wait],[16,alt],[0,n-alt+remain]],'星点到环心，这一拍怎么接？',
          c.pattern==='sweep'?['按到尾端','提前松手']:['点一下','跳过一拍'])
      }
      case 'aim':{
        // Follow only the visible moving subject. Compare one correction
        // against the opposite direction, then use the same shutter input.
        const path=[]
        for(let f=0;f<128;f++){
          const v=scene.snapshot()
          if(v.status!=='playing')break
          if(v.ready&&f>9){
            const shift=Math.min(19,f)
            for(const mask of [1,2,4,8]){
              const begin=path.slice(0,-shift),end=path.slice(-shift)
              if(end.some(m=>m===mask))continue
              const a=pack([...path,16,...Array(23).fill(0)])
              const b=pack([...begin,...Array(shift).fill(mask),16,...Array(23).fill(0)])
              const q=test(a,b,'按快门之前，准星怎么移？',['跟住目标',label(c,mask,shift)+'偏移'])
              if(q&&q.pair[0].score>q.pair[1].score)return q
            }
            break
          }
          const dx=v.subject.x-v.x-v.vx*.075,dy=v.subject.y-v.y-v.vy*.075
          const m=(Math.abs(dx)<7?0:dx<0?1:2)|(Math.abs(dy)<7?0:dy<0?4:8)
          path.push(m);scene.step(1/60,frame(m))
        }
        break
      }
      case 'merge':{
        // Use the game's own public idle hint. Do not peek at the next deal.
        if(start.length||s.animating||s.selection.length||s.helpAfter>240)break
        const visible=roll(scene,[[0,s.helpAfter+2]]).snapshot(),path=visible.suggested
        if(path?.length<2||s.cursor!==path?.[0])break
        const dirs=[1,2,4,8],steps=[-1,1,-s.cols,s.cols]
        const dir=(a,b)=>dirs[steps.indexOf(b-a)]
        const moves=path.slice(1).map((to,i)=>dir(path[i],to))
        if(moves.some(x=>!x))break
        const link=c.pattern==='pulse'
        const end=link?moves.length-1:0
        const head=[[16,3],[0,24],...moves.slice(0,end).flatMap(m=>[[m,3],[0,19]])]
        const last=path[end],aim=m=>last+steps[dirs.indexOf(m)]
        const legal=m=>aim(m)>=0&&aim(m)<s.board.length&&(m>2||Math.floor(aim(m)/s.cols)===Math.floor(last/s.cols))
        for(const alt of dirs.filter(m=>m!==moves[end]&&legal(m))){
          const arms=[moves[end],alt].sort((a,b)=>a-b)
          const chosen=arms.map(m=>choose(m,[[16,3],[0,65]]))
          const q=check(create,c,[head,...chosen],kit)
          if(!q?.point)continue
          q.question=link?'再接哪一格能连成串？':c.pattern==='switch'?'和哪一格合并才能升级？':'跟哪一格交换能消除？'
          q.labels=arms.map(m=>directional[m]+(link?'连':c.pattern==='switch'?'合并':'交换'))
          return q
        }
        break
      }
      case 'logic':{
        // Only nearby, visible moves. The first activated square is the limit:
        // never plan the full board, consult a solution or write scene state.
        const bits={left:1,right:2,up:4,down:8},front=[{board:s,moves:[]}],visited=new Set()
        for(let n=0;n<front.length&&n<52;n++){
          const {board,moves}=front[n]
          const key=board.player+'|'+board.boxes.join(',')
          if(visited.has(key))continue
          visited.add(key)
          const possible=board.previews.filter(x=>!x.block)
          const good=possible.find(x=>x.activate!=null)
          if(good){
            const other=possible.find(x=>x.activate==null)
            if(!other)continue
            const arms=[bits[good.key],bits[other.key]].sort((a,b)=>a-b)
            const head=moves.length?moves.flatMap(m=>[[m,3],[0,17]]):start
            const q=check(create,c,[head,...arms.map(m=>[[0,18],[m,3],[0,48]])],kit)
            if(q&&(!head.length||q.point)){
              q.question=c.pattern==='sweep'?'往哪边推，箱子能入圈？':c.pattern==='switch'?'往哪走能踩亮下一格？':'一滑到底，往哪边停？'
              return q
            }
          }
          if(start.length||moves.length>=7)continue
          for(const m of possible){
            if(front.length>=90)break
            const next=[...moves,bits[m.key]]
            const state=roll(create({...c}),next.flatMap(k=>[[k,1],[0,1]])).snapshot()
            if(state.status==='playing'&&!state.score)front.push({board:state,moves:next})
          }
        }
        break
      }
      case 'circuit':{
        // Rotating a tile can extend the live wire even before a lamp turns on.
        const horizontal=c.pattern==='pulse'
        const positions=horizontal?[1,2]:[1,2,4,8]
        let power=null
        for(const n of [1,2,3]){
          for(const d of positions){
            if(d===1&&s.x<=(horizontal?1:0)||d===2&&s.x===s.cols-1||d===4&&!s.y||d===8&&s.y===s.rows-1)continue
            const steps=Array.from({length:n},()=>[[16,3],[0,25]]).flat()
            const a=choose(0,steps),b=choose(d,steps)
            const q=test(a,b,horizontal?'哪一列能把光接过去？':'转动哪一格，光路会变？',
              ['留在这里',directional[d]+'一格'].map(v=>v+' · '+(horizontal?'移':'转')+n+'次'))
            if(!q)continue
            if(q.impact.changed.includes('进度'))return q
            if(!power&&q.impact.changed.includes('通电格'))power=q
          }
          if(power)return power
        }
        break
      }
      case 'deck':{
        if(s.phase!=='draft'){
          for(const [a,b] of [[1,2],[0,1],[0,2]]){
            const q=test(choose(a),choose(b))
            if(q)return q
          }
          break
        }
        // Stop at the replacement itself. A second action would play a hand
        // and wrongly attribute its cost and light to the chosen upgrade.
        for(const [a,b] of [[1,2],[0,1],[0,2]]){
          const q=test(choose(a),choose(b))
          if(!q||!q.impact.changed.includes('换入')||q.pair.some(x=>x.phase!=='play'||x.plays!==s.plays))continue
          q.question='这次升级，换哪张进手牌？'
          q.labels=q.pair.map(x=>'选'+x.last.name)
          return q
        }
        // Never play a follow-up hand to force a visible divergence.
        break
      }
      case 'deduce':
      case 'tactics':
      case 'collect':
      case 'workshop':
      case 'roster':{
        const four=['collect','tactics'].includes(c.engine)
        const arms=four?[[1,2],[4,8],[0,1],[0,2],[0,4],[0,8]]:[[1,2],[0,1],[0,2]]
        for(const [a,b] of arms){
          const p=test(choose(a),choose(b))
          if(!p)continue
          if(c.engine==='roster'&&s.phase==='pick')p.question='这轮谁上场？记得看下一轮要谁。'
          if(c.engine==='workshop'&&s.station)p.question='现在在'+s.station+'，下一步去哪里？'
          if(c.engine==='deduce'&&s.prompt)p.question=s.prompt
          return p
        }
        break
      }
    }
    return null
  }
  // A new goal may be compared only after a full replay. A matching score,
  // seed, title, or even a matching final position alone is insufficient.
  function retrace(create,kit,from,c){
    const nope=(why,tick=0)=>({ok:false,why,tick})
    const old=from?.config
    if(!old||Boolean(old.challenge)===Boolean(c.challenge))return nope('进阶设置相同')
    const fields=Object.keys({...old,...c}).filter(k=>k!=='challenge')
    if(fields.some(k=>!same(old[k],c[k])))return nope('不只进阶目标发生了变化')
    const prior=kit.open(create,old,from.point)
    if(!prior)return nope('无法核对原来这一步')
    const original=create({...old}),changed=create({...c})
    // The additional goal is a read-only observer. All other exported fields,
    // including the lead partner, commitments and the branch history, must agree.
    const core=snapshot=>{const {goal,...state}=snapshot;return state}
    let tick=0
    const match=()=>{
      const a=original.snapshot(),b=changed.snapshot()
      if(Boolean(a.goal)===Boolean(b.goal)||a.status!=='playing'||b.status!=='playing')return false
      return same(core(a),core(b))
    }
    if(!match())return nope('开局状态不同')
    for(const [mask,n] of prior.point.runs){
      for(let j=0;j<n;j++){
        original.step(1/60,frame(mask));changed.step(1/60,frame(mask));tick++
        if(!match())return nope('第 '+tick+' 步的局面不同',tick)
      }
    }
    const point=kit.seal(create,c,prior.point.runs)
    if(!point)return nope('这一步无法继续',tick)
    return {ok:true,point,tick,state:changed.snapshot()}
  }
  // Matching a team example requires every command to agree, not just a tag.
  function same(a,b){return JSON.stringify(a)===JSON.stringify(b)}
  function pick(create,c,kit,data={},raw=null){
    if(!kit.supported(c))return null
    const received=raw&&kit.open(create,c,raw)?.point
    if(raw&&!received)return null
    for(const row of data.examples||[]){
      if(row.tag!==kit.tag(c)||received&&!same(received.runs,row.tape[0]))continue
      const q=check(create,c,row.tape,kit,row.copy)
      if(q?.point?.end===row.end&&same(q.impact.summary,row.expected)){
        q.kind='example';q.here=!!received;q.id=row.id
        return q
      }
    }
    const pack=data.table?.[c.pattern]
    if(!pack?.paths?.length)return null
    const preferred=pack.variants[['flow','snap','weight'].indexOf(c.feel)]||[]
    const indices=Array.from(new Set([...preferred,...pack.paths.keys()]))
    for(const here of (received?[true,false]:[false])){
      // Bound the work even on a full minute of replay. When the shared
      // position has no tested split, never label a fresh example as theirs.
      const base=here?received.runs:[]
      // A card upgrade is a bounded two-way menu, including late hands.
      // The short search budget is for spatial planning, not these fixed taps.
      const ready=(!here||count(base)<800||c.engine==='deck')?natural(create,c,kit,base):null
      if(ready){
        ready.kind='computed';ready.here=here;ready.id=null
        return ready
      }
      if(here&&c.engine==='deck'&&roll(create({...c}),base).snapshot().phase==='draft')continue
      const order=here&&count(received.runs)>1000?indices.slice(0,2):indices
      for(const index of order){
        const [prefix,one,two]=pack.paths[index]
        const start=here?received.runs:prefix
        const branches=(c.seed+index+one.length)%2?[one,two]:[two,one]
        const q=check(create,c,[start,...branches],kit)
        if(!q||here&&!q.point)continue
        if(q.point&&!here&&!kit.seal(create,c,q.point.runs,27))q.point=null
        q.kind='computed';q.here=here;q.id=null
        return q
      }
    }
    return null
  }
  return {frame,roll,pack,unpack,legal,count,difference,marks,contrast,label,question,check,pick,retrace}
}

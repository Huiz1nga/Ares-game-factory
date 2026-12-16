export function mountOrchard(createHarvest,createArt,savePage) {
  const $=s=>document.querySelector(s)
  const view=$('#view'),art=createArt(view),dialog=$('#popup'),pull=$('#pull')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const levels={easy:'轻松',normal:'普通',hard:'挑战'}
  const initial=document.documentElement.dataset
  let config={difficulty:initial.difficulty,target:Number(initial.target)}
  let farm,s,current,down,owner,blocked,paused=false,lastFrame=0,acc=0,elapsed=0,toastTimer,origin=null
  const tick=1/60
  const ui={needle:$('#needle'),meter:$('#meter'),force:$('#force'),progress:$('#progress'),button:$('#pull span'),flight:$('#flight'),bag:$('#bag')}
  const icon=key=>`<svg aria-hidden="true"><use href="#${key}"/></svg>`
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value}
  const notify=value=>{
    clearTimeout(toastTimer)
    $('#toast').hidden=false
    $('#toast').textContent=value
    toastTimer=setTimeout(()=>$('#toast').hidden=true,2600)
  }
  const beds=Array.from({length:3},(_,i)=>{
    const button=document.createElement('button')
    button.id='bed'+i
    button.onclick=()=>usePlot(i)
    $('#beds').append(button)
    return button
  })

  function task() {
    const n=s.inventory.fruit.length, bottled=!!s.inventory.juice
    const phase=bottled?3:n>=2?2:1
    text($('#stage'),(s.score===0?'首单':'第 '+Math.min(s.score+1,s.target)+' 单')+' · 第 '+phase+' 步')
    text($('#level'),levels[config.difficulty])
    let title,tip
    if (bottled) {
      title='把橘汁送出去'
      tip='成品架只能放一瓶。点交付赚 8 币，订单进度加 1。'
    } else if(n>=2) {
      title=n===s.capacity?'果袋满啦':'开动压榨器'
      tip='2 颗榨成 1 瓶，交付赚 8 币。回售会卖掉整袋，每颗 3 币，不算订单。'
    } else if(current<0) {
      title='去苗圃摘果'
      tip='给幼苗浇水再换轮，重复两次就能采摘。空地和枯苗可免费补种。'
    } else {
      title=n===1?'再采一颗就能榨汁':s.score?'采两颗做下一瓶':'先采两颗橘子'
      tip='按到绿区偏右松手，退回左侧再按。累计停留 0.9 秒就能摘下。'
      if(s.tension.phase==='failed') {
        title='松手，再试一次'
        tip=`果子还在。别一直按，进绿区就松手。再连续过载 ${s.maxFailures-s.failures} 次会结束。`
      }
    }
    text($('#task'),title)
    text($('#tip'),tip)
    text($('#fruit'),n+' / '+s.capacity)
    text($('#coins'),String(s.coins))
    text($('#score'),s.score+' / '+s.target)
    $('#process').disabled=n<2 || bottled
    $('#deliver').disabled=!bottled
    $('#sell').disabled=n===0
    $('#expand').disabled=s.capacity===7 || s.coins<10
    $('#slots').innerHTML=Array.from({length:s.capacity},(_,i)=>'<i>'+(i<n?icon('orange'):'')+'</i>').join('')
    $('#shelf').innerHTML=bottled?icon('bottle'):'待装瓶'
    text($('#price'),n?'全卖得 '+3*n+' 币':'每颗 3 币')
    text($('#cost'),s.capacity===7?'已升至 7 格':'10 币换 7 格')
    text($('#round'),'第 '+s.round+' 轮')
    s.plots.forEach((p,i)=>{
      const b=beds[i]
      const [picture,label]=p.state==='ripe'?['orange','采摘']:p.state!=='growing'?['leaf',p.state==='withered'?'补种':'播种']:
        p.watered?['leaf','已浇']:['drop','浇水']
      b.innerHTML=`<b>${i+1}</b>${icon(picture)}${label}`
      b.dataset.state=p.state
      b.disabled=p.watered
      b.setAttribute('aria-label',`${i+1} 号地块，${label}，生长 ${p.stage} 阶`)
    })
  }

  function gauge() {
    const meter=s.tension
    const power=meter.phase==='pulling'?meter.force:0
    const pct=Math.min(100,Math.round(power*100))
    ui.needle.style.left=pct+'%'
    ui.meter.setAttribute('aria-valuenow',pct)
    text(ui.force,'力度 '+Math.round(power*100)+'%')
    text(ui.progress,'绿区累计 '+(Math.floor(meter.progressMs/100)/10).toFixed(1)+' / 0.9 秒')
    const full=s.inventory.fruit.length>=s.capacity
    pull.disabled=!down && (full||current<0)
    pull.classList.toggle('down',down)
    pull.classList.toggle('release',down && power>.62)
    const label=down && blocked?'请松手':full?'果袋已满':current<0?'树上已采完':
      down?(power>.62?'现在松手':power>=.4?'快到橙色就松手':'继续按住'):
      power>0.59?'等指针回到绿区中间':meter.phase==='pulling'?'再按一下补力':'按住拉枝'
    text(ui.button,label)
    pull.setAttribute('aria-pressed',String(down))
    const f=s.feedback
    ui.bag.style.transform=f?'scale('+(1+f.pulse*.1)+')':''
    ui.flight.hidden=!f||!origin
    if(f && origin) {
      const scene=view.getBoundingClientRect(),bag=ui.bag.getBoundingClientRect(),v=f.flight
      const x=origin.x*scene.width*(1-v)+(bag.left-scene.left+24)*v
      const y=origin.y*scene.height*(1-v)+(bag.top-scene.top+20)*v-60*Math.sin(Math.PI*v)
      ui.flight.style.transform=`translate(${x-22}px,${y-22}px) scale(${1-.55*v})`
    }
  }

  function selectNext(start,direction=1) {
    for(let j=1;j<=s.branches.length;j++) {
      const i=(start+j*direction+s.branches.length)%s.branches.length
      if (s.branches[i]) return i
    }
    return -1
  }

  function sync(event,refresh=false) {
    s=farm.snapshot()
    if (event==='collected') {
      const plot=s.mode==='harvest'
      origin=art.origin(plot,plot?s.plot:s.branch)
      if(!plot) current=selectNext(s.branch)
    }
    if (event) {
      if (down && ['overload','lost','collected','empty','full'].includes(event)) blocked=true
      const message=$('#message')
      message.classList.toggle('warning',['overload','lost','full'].includes(event))
      let info=s.hint
      if (event==='advanced') {
        const {ripened,withered}=s.last
        info=ripened.length?'成熟了，点苗圃里的「采摘」入袋。':withered.length?'有苗枯萎，可以免费补种。':'换轮完成，给长出花的幼苗再浇一次水。'
      }
      if(event==='collected' && !s.branches.some(Boolean))info='树上的橘子采完了，苗圃还可以继续种。'
      if(event==='processed') info='架上已有 1 瓶鲜橘汁，可交付。'
      if(event==='sold' && s.coins>=10 && s.capacity===4) info=`回售得 ${s.last.income} 币，够扩充果袋了。`
      text(message,info)
    } else if(s.tension.phase==='pulling') {
      const message=$('#message')
      message.classList.remove('warning')
      text(message,s.hint)
    }
    if(refresh||event) task()
    gauge()
    if(s.status!=='playing' && !dialog.open) finish()
  }

  function frame(now) {
    if (!paused && !document.hidden && s.status==='playing') {
      const delta=lastFrame?Math.min(.16,(now-lastFrame)/1000):0
      acc+=delta
      elapsed+=delta
      let event=null
      while(acc+1e-9>=tick) {
        event=farm.step(tick,{action:down})||event
        acc-=tick
      }
      if (event || s.feedback || s.tension.phase==='pulling' || down) sync(event)
      if(!reduced || event || down || s.feedback || s.tension.phase==='pulling') paint()
    }
    lastFrame=now
    requestAnimationFrame(frame)
  }
  function paint() {art.draw(s,current,reduced?0:elapsed)}
  function begin(source,index=current) {
    if(paused||down||s.status!=='playing'||pull.disabled||index<0)return
    if(!s.branches[index]) {notify('这颗已摘下，请选另一颗橘子。');return}
    current=index
    down=true
    owner=source
    blocked=false
    farm.step(0,{})
    sync(farm.step(0,{mode:'pull',index,action:true}),true)
    paint()
  }
  function end(source) {
    if(!down || source!==owner)return
    down=false
    owner=null
    farm.step(0,{})
    sync(null)
    paint()
  }
  function perform(mode,index) {
    if(paused||down||s.status!=='playing')return
    farm.step(0,{})
    const event=farm.step(0,{mode,index,action:true})
    farm.step(0,{})
    sync(event,true)
    paint()
  }
  function usePlot(i) {
    const p=s.plots[i]
    perform(p.state==='ripe'?'harvest':p.state==='growing'?'water':'plant',i)
  }
  function suspend() {
    down=blocked=false
    owner=null
    farm.step(0,{paused:true})
    acc=lastFrame=0
    gauge()
  }
  function resume() {
    farm.step(0,{})
    lastFrame=0
    gauge()
  }
  function start() {
    farm=createHarvest({...config,reducedMotion:reduced})
    current=0
    down=blocked=false
    owner=origin=null
    lastFrame=acc=elapsed=0
    sync(null,true)
    $('#message').className=''
    text($('#message'),`连续过载 ${s.maxFailures} 次会结束。拉枝成功就清零。`)
    paint()
  }

  function popup(title,body,foot) {
    paused=true
    suspend()
    dialog.innerHTML=`<h2 id="dialog-title">${title}</h2>${body}<footer>${foot}</footer>`
    if (!dialog.open) dialog.showModal()
  }
  const button=(key,label,active=false)=>`<button data-cmd="${key}" class="${active?'primary':''}">${label}</button>`
  function finish() {
    const won=s.status==='won'
    popup(won?'今天的订单送完啦':'拉枝太紧，歇一下',
      `<p>这一局交付 ${s.score} / ${s.target} 瓶，余额 ${s.coins} 币。</p><p>${won?'可以换个目标，或把当前版本下载到本机。':'指针进绿区后松手，回落时再补力。也能通过浇水、换轮种出橘子。'}</p>`,
      button('save','下载')+button('edit','改一版')+button('restart','再来一局',true))
  }
  function settings() {
    const choices=(name,items,selected)=>`<div class="radios">${items.map(([value,label])=>
      `<label><input type="radio" name="${name}" value="${value}" ${value===selected?'checked':''}><span>${label}</span></label>`).join('')}</div>`
    popup('改一版',
      `<fieldset><legend>订单目标</legend>${choices('target',[3,5,7].map(n=>[n,n+' 瓶']),config.target)}</fieldset>
      <fieldset><legend>拉枝难度</legend>${choices('difficulty',Object.entries(levels),config.difficulty)}</fieldset>
      <p id="rule"></p><p>应用后会从零开始，取消可继续当前一局。</p>`,
      button('cancel','取消')+button('apply','应用并重开',true))
    const read=()=>{
      const target=Number($('[name=target]:checked').value)
      const limit={easy:4,normal:3,hard:2}[$('[name=difficulty]:checked').value]
      text($('#rule'),`需要 ${target*2} 颗橘子。连续过载 ${limit} 次结束。${target===7?'树上只有 12 颗，至少还需在苗圃收 2 颗。':''}`)
    }
    dialog.querySelectorAll('input').forEach(el=>el.onchange=read)
    read()
  }
  function requestRestart() {
    popup('重新开一局？','<p>本局的订单、果袋和余额会清零。难度和目标不变。</p>',button('cancel','继续本局')+button('restart','确认重开',true))
  }
  function help() {
    popup('果园玩法',`<ol>
      <li>按住拉枝或空格，指针到绿区中间就松手，退回绿区左侧再补力。多次经过绿区也能累计进度。</li>
      <li>每两颗橘子榨一瓶汁。先交付腾出架子，再榨下一瓶。只有交付计入订单。</li>
      <li>回售会卖掉整袋鲜果，每颗 3 币。攒够 10 币可将果袋从 4 格扩到 7 格。</li>
      <li>每格浇水后换轮，两次成熟再点采摘。连续缺水或成熟未收两轮会枯萎，可免费补种。</li></ol>
      <p>左右键选果，空格拉枝。J 榨汁，K 交付，S 回售，E 扩袋。数字 1 至 3 管理苗圃，N 换轮。</p>
      <p>下载的 HTML 保留难度和目标，打开时从新的一局开始。</p>`,button('cancel','继续玩',true))
  }
  async function download() {
    const msg=$('#download')
    msg.disabled=true
    try {await savePage({...config}); notify('已生成离线 HTML，打开即可从头玩。')}
    catch {notify('生成失败，请检查本机文件是否齐全，再重试。')}
    finally {msg.disabled=false}
  }

  dialog.oncancel=e=>{if(s.status!=='playing')e.preventDefault()}
  dialog.onclose=()=>{paused=false;resume()}
  dialog.onclick=e=>{
    const cmd=e.target.closest('button')?.dataset.cmd
    if(!cmd)return
    if(cmd==='save')return download()
    if(cmd==='edit')return settings()
    if(cmd==='cancel' && s.status!=='playing')return finish()
    if(cmd==='apply')config={target:Number($('[name=target]:checked').value),difficulty:$('[name=difficulty]:checked').value}
    dialog.close()
    if(cmd==='apply'||cmd==='restart')start()
  }
  $('#help').onclick=help
  $('#restart').onclick=requestRestart
  $('#settings').onclick=settings
  $('#download').onclick=download
  for(const key of ['advance','process','deliver','sell','expand'])$('#'+key).onclick=()=>perform(key)

  function pointer(e) {
    if(e.button!==0||!e.isPrimary||paused)return
    const target=e.currentTarget
    const hit=target===view?art.hit(e.clientX,e.clientY):{branch:current}
    if (!hit) return
    e.preventDefault()
    if ('plot' in hit) return usePlot(hit.plot)
    target.setPointerCapture(e.pointerId)
    begin(e.pointerId,hit.branch)
  }
  for(const el of [view,pull]) {
    el.addEventListener('pointerdown',pointer)
    for(const name of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(name,e=>end(e.pointerId))
    el.oncontextmenu=e=>e.preventDefault()
  }
  window.addEventListener('keydown',e=>{
    if(paused||e.ctrlKey||e.metaKey||e.altKey||s.status!=='playing')return
    if(e.code==='Space'||(e.key==='Enter' && e.target===pull)) {
      e.preventDefault()
      if(!e.repeat)begin('key')
      return
    }
    if(e.repeat||down)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault()
      current=selectNext(current,e.key==='ArrowLeft'?-1:1)
      if(current>=0) {farm.step(0,{mode:'pull',index:current});sync(null,true);paint()}
    } else if(['1','2','3'].includes(e.key)) usePlot(Number(e.key)-1)
    else {
      const key={j:'process',k:'deliver',s:'sell',e:'expand',n:'advance'}[e.key.toLowerCase()]
      if(key && !$('#'+key).disabled)perform(key)
    }
  })
  window.addEventListener('keyup',e=>{if(e.code==='Space'||e.key==='Enter')end('key')})
  window.addEventListener('blur',suspend)
  window.addEventListener('focus',resume)
  document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume())
  start()
  requestAnimationFrame(frame)
}

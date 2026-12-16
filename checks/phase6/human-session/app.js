'use strict'
;(() => {
  const {create,labels}=SessionKit
  const $=s=>document.querySelector(s)
  const main=$('#app'),dialog=$('#modal')
  const books={synthetic:create()}
  const requestedExport=new Set()
  let current='synthetic',hold=false,roster=false,noticeTimer
  const book=()=>books[current]
  const synthetic=()=>current==='synthetic'
  const names={demand:'创作需求',pair:'两版盲选'}
  const button=(cmd,title,cls='',disabled=false) => '<button type="button" data-cmd="'+cmd+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+title+'</button>'
  const primary=(cmd,title,disabled=false)=>button(cmd,title,'primary',disabled)
  const tag=text=>'<span class="tag">'+text+'</span>'
  const p=(txt,cls='muted')=>'<p class="'+cls+'">'+txt+'</p>'
  const heading=(k,title,note)=>'<div class="intro"><div class="eyebrow">'+k+'</div><h1>'+title+'</h1>'+p(note)+'</div>'
  const actions=(...buttons)=>'<div class="actions">'+buttons.join('')+'</div>'
  const rows=(kind,vals)=>'<div class="numberline">'+vals.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</div>'
  const qLabels={intent:'保留原意',replay:'愿意再玩',swap:'同意以后换位'}
  const questions={intent:'这版保留了你原本想做的事吗？',replay:'你愿意再玩一次这版吗？',
    swap:'以后，是否同意系统在同三款参考之间调整玩法、画面和操控的分工？'}
  const cardArt = kind => kind==='demand'?
    '<svg viewBox="0 0 150 109" width="150" height="109" aria-hidden="true"><path d="M12 89Q47 51 125 37" fill="none" stroke="#a2b6a5" stroke-width="2" stroke-dasharray="5 5"/><g transform="rotate(-13 76 58)"><rect x="42" y="15" width="71" height="88" rx="6" fill="#126755"/><rect x="34" y="8" width="71" height="88" rx="6" fill="#deebd9" stroke="#126755" stroke-width="2"/><path d="M48 54h42m-42 12h35M48 78h25" stroke="#126755" stroke-width="3"/><circle cx="58" cy="32" r="10" fill="#ed835b"/><path d="m82 40 12-16H70Z" fill="#126755"/></g></svg>':
    '<svg viewBox="0 0 150 109" width="150" height="109" aria-hidden="true"><g transform="rotate(-12 52 58)"><rect x="19" y="16" width="63" height="82" rx="9" fill="#f7e3bf" stroke="#b66941" stroke-width="2"/><circle cx="51" cy="57" r="17" fill="#c65d39"/></g><g transform="rotate(12 100 55)"><rect x="70" y="10" width="63" height="82" rx="9" fill="#fffbef" stroke="#126755" stroke-width="2"/><path d="m102 30 20 33H82Z" fill="#126755"/></g></svg>'
  function card(kind,t) {
    const need=kind==='demand'
    return '<article class="task '+kind+'"><div class="head"><div><div class="eyebrow">'+(need?'01　记录想法':'02　比较体验')+'</div><h2>'+names[kind]+'</h2></div>'+cardArt(kind)+'</div>'+
      p(need?'选出想做的事和优先项。没有试玩也能记录需求。':'主持人准备两份匿名作品，作者都试过后再选。')+
      '<div class="progressLabel"><span>已用名额</span><strong>'+t.used+' <small>/ '+t.target+'</small></strong></div>'+
      '<progress value="'+t.used+'" max="'+t.target+'"></progress>'+
      '<div class="counts">有效 '+t.valid+'　无效 '+t.invalid+'　撤回 '+t.withdrawn+'</div>'+
      primary('start-'+kind,t.used===t.target?'名额已用完':(need?'记录一份需求':'开始一组盲选')+'　→',t.used===t.target)+'</article>'
  }
  function answerLine(title,ans) {
    const {yes,no,unsure,skip}=ans.amounts
    return '<tr><th scope="row">'+title+'</th><td>'+yes+'</td><td>'+no+'</td><td>'+unsure+'</td><td>'+skip+'</td><td>'+(yes+no?yes+' / '+(yes+no):'未知')+'</td></tr>'
  }
  function summary(s) {
    const d=s.demand,b=s.pair
    const table=Object.keys(qLabels).map(k=>answerLine('需求 · '+qLabels[k],d[k])).join('')+
      ['1','2'].map(n=>['intent','replay'].map(k=>answerLine('包 '+n+' · '+qLabels[k],b['pack'+n][k])).join('')).join('')+
      answerLine('盲选 · '+qLabels.swap,b.swap)
    const v=b.packVotes
    return '<details class="box"><summary>统计与次序平衡'+(synthetic()?' · 仅为演练':' · 现场自报')+'</summary>'+
      p('只统计有效记录。需求已试玩 '+d.played+' 份，未试玩 '+(d.valid-d.played)+' 份。未试玩不填前两问。末列只以明确回答是或否的份数为分母。')+
      '<div class="scroll"><table><thead><tr><th>问题</th><th>是</th><th>否</th><th>不确定</th><th>跳过</th><th>是 / 明确回答</th></tr></thead><tbody>'+table+'</tbody></table></div>'+
      '<h3>盲选 · 按实际版本合计</h3>'+p('A、B 标签可能交换，请按匿名包比较。都不选、同样合适、无法判断与不回答分开计。')+
      rows('votes',[['包 1',v[1]],['包 2',v[2]],['同样合适',v.tie],['都不选',v.neither],['无法判断',v.unsure],['不回答',v.skip]])+
      '<h3>先后次序</h3><div class="scroll"><table><thead><tr><th>范围</th><th>A 先 / B 先</th><th>包 1 先 / 包 2 先</th><th>A 左 / B 左</th><th>包 1 左 / 包 2 左</th></tr></thead><tbody>'+
      [['planned','计划'],['used','已用'],['valid','有效']].map(([key,label])=>{
        const t=b.balance[key]
        return '<tr><th>'+label+'</th><td>'+t.AB+' / '+t.BA+'</td><td>'+t.pack1First+' / '+t.pack2First+'</td><td>'+t.choiceAFirst+' / '+t.choiceBFirst+'</td><td>'+t.pack1Left+' / '+t.pack2Left+'</td></tr>'
      }).join('')+'</tbody></table></div>'+p('有效组数可能不平衡。撤回、无效都占用原名额，不补抽。')+'</details>'
  }
  function desk(v) {
    const s=v.summary,none=!v.slots.length
    const state=s.humanFeedback==='unknown'?'未知':'有现场自报'
    const label=synthetic()?'演练不会计入现场。可载入五条虚构示例，或直接走一遍流程。':'仅供已获准的现场自填。请逐份说明用途，取得同意后再开始。'
    const tools=synthetic()?button('examples','载入演练示例','quiet',!none)+button('to-live',books.onsite?'返回现场记录':'切换到获准现场','quiet'):button('to-demo','返回合成演练','quiet')
    return '<div class="deskTitle">'+heading('主持人工作区','作者试用记录台',label)+
      '<div class="truth"><span>本册真人反馈</span><strong>'+state+'</strong><small>'+(synthetic()?'仅合成记录':'无法核实独立人数')+'</small></div></div>'+
      '<section class="cards">'+card('demand',s.demand)+card('pair',s.pair)+'</section>'+
      '<section class="toolbar">'+tools+button('roster','管理与撤回','quiet',none)+primary('export','核对并导出',none)+'</section>'+
      summary(s)+
      '<details class="box"><summary>使用前必读</summary>'+p('一个页面管理一批。两类名额分开，不能按份数推断人数。只有明确下载才会生成文件。没有自动保存、账号或导入入口。关闭或刷新会丢失两册。')+
      p('主持人请将两套仅含试玩内容的离线材料分别标记为包 1 与包 2，整批对应关系固定。先在另一块屏幕或设备备好两版，隐藏路径、标题、说明、评价和来源。这里仅收自报，不加载文件，也不验证是否实际操作。')+
      p('提交后作者可记下本页编号，当场要求撤回。若已有下载，必须由主持人另行删除旧文件并重新导出。主持人工作区应避开待选作者。')+'</details>'
  }
  function slots(v) {
    return heading('主持人工作区','管理与撤回','仅凭本册编号处理。撤回会删除回答。无效记录只留原因类别。原名额不再使用。')+
      button('desk','返回记录台')+
      '<ul class="roster">'+v.slots.map(r=>'<li><b>'+r.slot+'</b><span>'+names[r.kind]+' · '+labels.status[r.status]+'</span>'+
        (r.status==='withdrawn'?'':button('void-'+r.slot,'撤回','danger'))+(r.status==='valid'?button('bad-'+r.slot,'标记无效','quiet'):'')+'</li>').join('')+'</ul>'
  }
  function host(v) {
    const plan=v.plan
    return heading('主持人准备 · '+v.slot,'准备好后再交给作者',plan?'此页仅供主持人查看。请勿让作者看到匿名包与字母的对应关系。':'作者只需勾选，不填写原话。不要询问或记录姓名、账号及联系方式。')+
      (plan?'<div class="sequence">'+[0,1].map(i=>'<section>'+tag('第 '+(i+1)+' 个')+'<h2>包 '+plan.packs[i]+'　→　'+plan.order[i]+'</h2></section>').join('')+'</div>'+
        p('两版采用同一需求。按上面顺序在独立设备上备好材料，只展示 A 或 B 的标记。两边提供相同时间和操作帮助，结束前不公布来源和其他人的选择。'):
        p('若已准备一份对应的离线作品，可在选完需求后让作者试玩。没有作品时，选“还没试玩”即可。'))+
      p('请先点击下方按钮，确认页面只显示参与说明后再交给作者。','callout')+
      actions(primary('hand','隐藏准备信息，交给作者'),button('decline','返回记录台'))
  }
  function consent(v) {
    const pair=v.kind==='pair'
    return heading('参与说明 · '+names[v.kind],'是否自愿参与？',synthetic()?'这是内部演练。请只使用虚构选择，不记录真人反馈。':'本次回答仅用于内部改进试用体验。是否参加完全自愿，可以跳过反馈问题，随时停止或撤回。')+
      '<ul class="plain"><li>'+(pair?'试用两个版本，分别作答后再选择。可以都不选。':'用固定选项记录创作想法。没有试玩可以跳过体验。')+'</li>'+
      '<li>仅记录选项、匿名编号、顺序和记录状态。不要提供姓名、联系方式或其他个人信息。</li>'+
      '<li>页面不联网。主持人可主动下载匿名记录。请在本次现场结束前凭编号提出撤回，已下载副本须由主持人删除。</li></ul>'+
      actions(primary('consent',synthetic()?'按演练流程继续':'我自愿参加并同意记录'),button('decline','不参加，直接退出'))
  }
  function options(name,title,dict,cols='') {
    return '<fieldset><legend>'+title+'</legend><div class="options '+cols+'">'+Object.entries(dict).map(([key,label])=>
      '<label><input type="radio" autocomplete="off" name="'+name+'" value="'+key+'"><span>'+label+'</span></label>').join('')+'</div></fieldset>'
  }
  function go(cmd,text='下一步') {return '<div class="next">'+primary(cmd,text,true)+'</div>'}
  function active(v){
    const pair=v.kind==='pair',ver=pair?'版本 '+v.version:'这份作品'
    let body=''
    if (v.stage==='request') body=heading('创作需求','想做怎样的体验？','选最接近想法的一项。选项有限，不记录原话。')+
      options('activity','最想做的事',labels.activity)+options('priority','最想保留什么？',labels.priority)+options('pace','偏好的节奏',labels.pace)+go('request')
    if (v.stage==='play') body=heading(pair?'第 '+v.position+' / 2 版':'体验确认',pair?'请试用版本 '+v.version:'现在有作品可以试玩吗？',
      pair?'请在主持人准备的另一块屏幕上操作这一版。完成后再继续。':'如有对应作品，请先操作再继续。还没试玩也能保留需求。')+
      actions(primary('played','我已试过'+ver),pair?'':button('unplayed','还没试玩，只记录需求'))
    if (v.stage==='review') body=heading('独立反馈',ver+'的体验','分别选择。可以不回答。')+
      ['intent','replay'].map(q=>options(q,questions[q],labels.answer,'four')).join('')+go('review')
    if (v.stage==='choice') {
      const choices=Object.fromEntries([...v.choices].map(k=>[k,'版本 '+k]))
      body=heading('两版盲选','更倾向哪一版？','按你自己的体验选择。所有选项同样有效。')+
        options('vote','你的选择',{...choices,tie:labels.vote.tie,neither:labels.vote.neither,unsure:labels.vote.unsure,skip:labels.vote.skip},'votes')+go('vote','确认选择')
    }
    if (v.stage==='swap') body=heading('独立问题','关于以后的分工','只问你对以后创作的意愿。这次回答不会更改作品，也不会变成自动授权。')+
      options('swap',questions.swap,labels.answer,'four')+go('finish',synthetic()?'提交演练记录':'提交本次匿名记录')
    return body+'<div class="exit">'+button('void','停止并撤回','danger')+button('bad','本次无效','quiet')+'</div>'
  }
  function render(focus=true) {
    const v=book().screen()
    $('#mode').innerHTML=tag(synthetic()?'合成演练':'获准现场 · 自填')
    document.body.classList.toggle('onsite',!synthetic())
    const deskView=!hold&&v.stage==='desk'
    let page
    if(hold) page=heading('已结束',hold,'请交还主持人。')+button('desk','主持人接回')
    else if(deskView) page=roster?slots(v):desk(v)
    else if(v.stage==='host') page=host(v)
    else if(v.stage==='consent') page=consent(v)
    else if(v.stage==='receipt') page=heading('本次编号 '+v.slot,synthetic()?'演练已完成':'本次记录已提交','请记下编号。如需撤回，请在现场结束前告诉主持人。')+
      actions(primary('close','完成并交还主持人'),button('void','撤回这份记录','danger'))
    else page=active(v)
    main.innerHTML=deskView?page:'<article class="sheet">'+page+'</article>'
    for(const x of main.querySelectorAll('input')) x.checked=false
    if(focus){main.focus({preventScroll:true});window.scrollTo(0,0)}
  }

  function tell(txt) {
    const z=$('#notice')
    z.textContent=txt;clearTimeout(noticeTimer)
    noticeTimer=setTimeout(()=>{z.textContent=''},4200)
  }
  function modal(title,note,body,confirm,action,needsChecks=false) {
    dialog.innerHTML='<h2 id="promptTitle">'+title+'</h2>'+p(note)+body+
      actions(button('cancel','取消'),primary('confirm',confirm,needsChecks))
    dialog.showModal()
    const confirmEl=dialog.querySelector('[data-cmd="confirm"]')
    const checks=[...dialog.querySelectorAll('input')]
    const satisfied=()=>checks.length>0&&(checks[0].type==='radio'?checks.some(x=>x.checked):checks.every(x=>x.checked))
    dialog.onchange=()=>{confirmEl.disabled=!satisfied()}
    dialog.querySelector('[data-cmd="cancel"]').onclick=()=>dialog.close()
    confirmEl.onclick=()=>{
      if(needsChecks&&!satisfied())return
      const value=checks.find(x=>x.checked)?.value
      dialog.close();action(value)
    }
  }
  function confirmVoid(slot,bad) {
    const fromDesk=book().screen().stage==='desk'
    function erase(why){
      book().voidEntry(why,slot)
      if(!fromDesk) hold=bad?'已标记无效':'已经撤回'
      render()
    }
    const warning=requestedExport.has(current)?' 已有下载请求，主持人须删除本册旧副本并重新导出。':''
    if(!bad) modal('确认撤回'+(slot?' '+slot:'')+'？','回答会被删除，只保留编号和撤回状态。原名额不会重新使用。'+warning,'','确认撤回',()=>erase('withdrawn'))
    else {
      modal('标记无效'+(slot?' · '+slot:''),'出现流程问题时使用。回答会被删除。都不选和不确定仍属于有效选择。'+warning,
        options('reason','无效原因',labels.invalid),'确认无效',erase,true)
    }
  }
  function changeBook(){
    modal('进入获准现场记录？','只有已取得本次试用授权的主持人才能切换。每位作者还须单独同意。现场册与演练册互相隔离，不转入任何演练记录。',
      '<label class="check"><input type="checkbox" autocomplete="off">我确认本次匿名试用已经获准。</label>'+
      '<label class="check"><input type="checkbox" autocomplete="off">我将只记录现场作者自填，使用匿名材料并负责撤回处理。</label>',
      '进入现场记录',()=>{
        books.onsite??=create('onsite',true)
        current='onsite';roster=false;render()
      },true)
  }
  function exportBook(){
    const v=book().screen(),s=v.summary
    modal('核对本次下载',labels.source[current]+'。创作需求 '+s.demand.used+' 份，两版盲选 '+s.pair.used+' 组。'+(synthetic()?'文件会标记为演练，不计入真人反馈。':'仅供内部使用，不得公开逐份回答。'),
      p('JSON 包含有效回答、已用编号、无效类别和撤回占位。含有效盲选的实际版本对照，务必避开待选作者。下载后请删除同册旧副本。','callout'),
      '下载本册 JSON',()=>{
        const data=book().exportData()
        const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'})
        const url=URL.createObjectURL(blob),a=document.createElement('a')
        a.href=url;a.download=synthetic()?'造场-仅演练-匿名记录.json':'造场-现场自报-匿名记录.json'
        document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
        requestedExport.add(current)
        tell('已请求浏览器下载，请确认文件保存成功。')
      })
  }
  const selected=key=>main.querySelector('input[name="'+key+'"]:checked')?.value
  main.onchange=()=>{
    const el=main.querySelector('.next button')
    if(el)el.disabled=![...main.querySelectorAll('fieldset')].every(f=>f.querySelector('input:checked'))
  }
  main.onclick=e=>{
    const el=e.target.closest('button[data-cmd]')
    if(!el||el.disabled||dialog.open)return
    const cmd=el.dataset.cmd
    const b=book()
    try{
      switch(cmd){
        case 'start-demand': b.start('demand');break
        case 'start-pair': b.start('pair');break
        case 'hand': b.hand();break
        case 'consent': b.consent(true);break
        case 'decline': {
          const author=b.screen().stage==='consent'
          b.decline()
          if(author)hold='没有记录本次回答'
          break
        }
        case 'request': b.request(selected('activity'),selected('priority'),selected('pace'));break
        case 'played': b.played(true);break
        case 'unplayed': b.played(false);break
        case 'review': b.review(selected('intent'),selected('replay'));break
        case 'vote': b.vote(selected('vote'));break
        case 'finish': b.finish(selected('swap'));break
        case 'close': b.close();hold='记录已完成';break
        case 'desk': roster=false;hold=false;break
        case 'roster': roster=true;break
        case 'examples': b.examples();tell('已载入五条合成示例，现场册不变。');break
        case 'to-live': return changeBook()
        case 'to-demo': current='synthetic';break
        case 'export': return exportBook()
        default:
          if(/^(bad|void)(-[DP]\d{2})?$/.test(cmd))return confirmVoid(cmd.split('-')[1]||null,cmd.startsWith('bad'))
          return
      }
      $('#notice').textContent=cmd==='examples'?$('#notice').textContent:''
      render()
    }catch{tell('请完成本步选择后再继续。')}
  }
  dialog.onclose=()=>{if(!dialog.open){dialog.innerHTML='';dialog.onchange=null}}
  // Do not allow a restored back/forward cache page to expose the previous book.
  window.addEventListener('pagehide',()=>{
    if(dialog.open)dialog.close()
    dialog.replaceChildren();main.replaceChildren()
    delete books.onsite;books.synthetic=create();current='synthetic';roster=false;hold=false;requestedExport.clear()
    $('#notice').textContent='';$('#mode').textContent=''
  })
  window.addEventListener('pageshow',e=>{if(e.persisted)render()})
  render(false)
})()

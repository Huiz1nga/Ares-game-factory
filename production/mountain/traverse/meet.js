// These functions share the original game's button epoch, rendering and audio
// lifecycle. A practice session never calls keepResult, sends a score or saves
// a personal best. Replaying a successful tour still uses the same engine.
let movie=null,practice=null,gift=null,decisions=0
function updateReelTools(){
 const visible=!!movie?.source.team
 const frame=reel.shown()
 const busy=reel.recording()
 for(const id of ['grab','sendcut']){
   const b=$(id)
   b.hidden=!visible
   b.disabled=!frame||busy
 }
 if(visible)set('grab',frame&&frame.index>frame.c.gates.length-3?'挑战最后三门':'从这刻接手')
}
function screenMovie(source,sample){
 movie={source,sample}
 phase('reel')
 try{
   reel.open(source)
   set('movieName',sample?'全山接力　·　AI 操作示范':source.c.name+'　·　本局')
   $('exitFilm').title=sample?'返回大厅':'返回成绩'
   $('exitFilm').setAttribute('aria-label',$('exitFilm').title)
   reel.frame(0);updateReelTools();cursor=performance.now()
 }catch{
   reel.stop();movie=null
   if(sample)lobby()
   else showResult()
   tell('这局未能生成回放，已保留成绩')
 }
}
function previewTour(){
 if(mode!=='lobby'||!s.team)return
 if(gift)return previewLeg(gift)
 sound.init()
 try{screenMovie(teamRun(cfg),true)}catch{tell('示范未能载入，可以直接出发')}
}
function chooseMoment(share){
 if(!movie||mode!=='reel'||!reel.tick()||reel.recording())return
 try{
   const trial=cut(movie.source,reel.tick(),movie.sample?'team':'local')
   if(share){exportGift(trial);tell('已准备离线三门挑战');return}
   trial.own=!movie.sample
   reel.stop();movie=null;previewLeg(trial)
 }catch{tell('无法接手这一段，请重播再试')}
}
function previewLeg(trial){
 practice=trial
 cfg=trial.entry.cfg
 s=comeback(trial);sessionBest=null
 view.frame(s,dt,'play',camera)
 sheet('routes','接力练习　 /　 '+timerText(s.t),'接手三道门',trialLead(trial),
   [button('开始挑战',startLeg,'primary'),button('导出挑战',()=>exportGift(trial)),button('跑全程',start),button('大厅',()=>lobby())])
 $('panel').dataset.kind='ready'
}
function startLeg(){
 if(!practice)return
 decisions=0
 s=comeback(practice)
 // Previous pass or penalty text belongs to the donor's run, not the three new gates.
 if(s.event?.type==='pass'||s.event?.type==='miss'||s.event?.type==='landing')s.event=null
 endAt=0;finishedUI=false;phase('play')
 sound.init();sound.play(true);sound.update(s)
 $('swap').hidden=true
 set('record','')
 $('sections').replaceChildren(document.createTextNode(''))
 updateHUD()
 view.frame(s,dt,'play',camera)
 cursor=performance.now()
}
function endLeg(){
 const trial=practice,r=record(trial.source,s)
 const active=decisions>=5
 const won=active&&r.score>=2
 endAt=performance.now()
 const again=button('再试这一刻',startLeg,'primary')
 const share=button('导出我的挑战',()=>{
   try{exportGift(shareReply(trial,s));tell('已准备你的三门挑战')}
   catch{tell('本次操作未能复演，未导出')}
 })
 const title=won?(r.score===3?'三门全过':'挑战完成'):(active?'再试一次':'试滑结束')
 sheet(won?'won':'lost',interval(trial)+'　 /　 接力练习',title,comparison(trial,r,active),
    [again,...(active?[share]:[]),button('跑全程',start),button('大厅',()=>lobby())])
 $('panel').dataset.kind='practice'
}
function relayLobby(){
 const show=!!s.team
 document.body.dataset.rally=show?'yes':'no'
 set('tagline',show?'全山接力　 /　 五段换项':'冬季山地运动会')
 set('issue',show?'1.72 KM':'VOL. 07')
 $('watch').hidden=!show
 if(!show)return
 $('watch').setAttribute('aria-label',gift?'重开来稿的三门挑战':'看接力示范，可随时接手')
 $('watch').querySelector('small').textContent=gift?'三门挑战　/　离线':'路线示范　/　AI 操作'
 $('watch').querySelector('b').textContent=gift?'重开来稿':'看高光，接着玩'
 $('story').innerHTML=legend(s)
 $('story').setAttribute('aria-label','自动换项，依次为'+s.team.map(k=>short[k]).join('、'))
}
function rallyHUD(){
 const el=$('objective')
 el.hidden=!s.team
 if(!s.team)return
 if(practice){
    set('lap','三门挑战')
    set('timer',timerText((s.tick-practice.source.tick)*dt))
    const cost=s.penalty-practice.source.penalty
    set('penalty',cost?'+'+cost.toFixed(2):'')
    set('count',(s.passed-practice.source.score)+'/3')
    set('stylePts',String(s.style-practice.source.style))
    set('needed','还剩 '+(practice.end-s.index)+' 道')
    set('place','练习')
    set('gateText','通过')
    const move=s.wing?'俯冲':s.gear==='bike'?'加油':'蓄力'
    set('how',s.tick-practice.source.tick<108?(touch?'左右键转向，按右侧'+move:'左右键转向，空格'+move):'')
    set('transition','');set('verse','')
    const length=s.c.gates[practice.end-1].d-practice.source.d
    const pct=clamp((s.d-practice.source.d)/length)
    $('progressbar').firstElementChild.style.width=pct*100+'%'
    $('progressbar').lastElementChild.style.left=pct*100+'%'
    $('sections').lastChild.textContent=interval(practice)
    el.hidden=true
    return
 }
 const onset=s.cuts.at(-1)?.time
 if(s.zone>0&&onset&&s.t-onset<1.8){
   set('transition',short[s.sport]+'　/　'+names[s.zone])
 }
 const label=cue(s,sections)
 set('objective',label)
 el.dataset.hint=String(!!$('how').textContent)
 el.dataset.active=String(!!(s.marks&(1<<s.zone)))
}

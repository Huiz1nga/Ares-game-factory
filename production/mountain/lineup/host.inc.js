// A selection only applies to this one mounted preview. Edits and full-race
// HTML downloads never accidentally keep a temporary practice or a prior log.
let pendingClip=null,inPractice=false,practiceLabel=null,activeKit=null
// The game sends practice state separately from scored runs. Never infer the
// current sport from the starting loadout during an exchange or a replay.
function trackPreview(msg){
 if(msg.type==='ZAOCHANG_READY'||msg.type==='ZAOCHANG_STARTED'||msg.type==='ZAOCHANG_END'){
   practiceLabel=activeKit=null
   return false
 }
 if(msg.type!=='ALPINE_SPORT'&&msg.type!=='ALPINE_PRACTICE')return false
 if(!Object.hasOwn(outfits,msg.sport))return true
 if(msg.type==='ALPINE_PRACTICE'){
   if(!['ready','playing','finished'].includes(msg.status))return true
   practiceLabel=msg.status
   if(!busy)phase=msg.status
 }else if(!practiceLabel&&phase!=='playing')return true
 activeKit=msg.sport
 if(!busy)render()
 return true
}
function reflectPreview(dirty,danger){
 if(busy||danger||!activeKit)return
 const name=outfits[activeKit].name
 get('name').textContent=name+' · '+(practiceLabel?'三门挑战':courses[applied.course].name)
 if(practiceLabel&&!dirty){
    get('state').textContent=phase==='paused'?'挑战已暂停':({ready:'等待接手',playing:'正在挑战',finished:'三门已结算'})[practiceLabel]
    action.querySelector('span').textContent=phase==='paused'?'继续挑战':practiceLabel==='finished'?'回看三门成绩':'回到三门挑战'
 }
}
function attachGift(html){
 // When the outer workshop also has a toolbar, a phone held sideways may
 // leave only 260px of content height. Keep all practice actions in view.
 const compact='<style>@media(orientation:landscape) and (max-height:365px){'+
  '#panel[data-kind]{padding-block:5px}#panel[data-kind] .sheet{width:min(80vw,415px)}'+
  '#panel[data-kind] h2{font-size:23px;margin:1px 0 6px}#panel[data-kind] #kicker{font-size:10px;line-height:1.25;margin-block:2px}'+
  '#panel[data-kind] #details{font-size:12px}#panel[data-kind] #details p{margin:5px 0;font-size:12px;line-height:1.4}'+
  '#panel[data-kind] .passband{padding-top:5px}#panel[data-kind] .foe{padding:6px;font-size:12px}'+
  '#panel[data-kind] #actions{margin-top:8px;gap:5px}#panel[data-kind] #actions button{min-height:36px;height:36px}'+
  '#panel[data-kind] #actions button.primary{font-size:15px;height:39px}#panel[data-kind] #shut{top:0}}<\/style>'
 html=html.replace('</head>',()=>compact+'</head>')
 const gift=pendingClip;pendingClip=null
 inPractice=!!gift
 if(!gift)return html
 const marker='id="trail-run" type="application/json">{}<\/script>'
 if(!same(valid(gift.cfg),requested)||html.split(marker).length!==2)throw Error('接力记录与当前赛制不同')
 return html.replace(marker,()=>marker.replace('{}',()=>json(gift)))
}
function standaloneGame(config){
 const bootstrap='<script>window.ALPINE_PACKED=true;window.ALPINE_EMBED=true;<\/script>'
 const original='window.gameConfig=window.gameConfig||'+json(pack.game_config)+';'
 if(pack.game_code.split(bootstrap).length!==2||pack.game_code.split(original).length!==2)throw Error('版本校验失败')
 return pack.game_code.replace(bootstrap,'').replace(original,()=>'window.gameConfig=window.gameConfig||'+json(valid(config))+';')
}
get('tweak').onclick=()=>{
 send('PAUSE')
 expand(false)
 const focus=get('sports').querySelector('[aria-pressed=true]')
 focus?.focus({preventScroll:true})
 document.querySelector('.side').scrollIntoView({block:'start',behavior:'instant'})
}

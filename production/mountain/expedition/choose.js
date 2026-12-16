const raceVideos=@@MOVIES@@
const menu=[
 {key:'ski',cn:'双板',en:'ALPINE',title:'从雪顶到山脚',race:'越峰联赛',text:'跳台前按住蓄力，离地后松手。穿过针叶林，飞越冰谷，再落雪冲线。',cfg:{course:'summit',sport:'ski'}},
 {key:'board',cn:'单板',en:'SNOWBOARD',title:'蓝调夜场飞台',race:'凌空终点',text:'公园起步，靠右找高台。空中放开动作键，落稳再转向。最后一段换翼装，在冰谷中冲线。',cfg:{course:'skyline',sport:'board',scene:'blue'}},
 {key:'bike',cn:'越野摩托',en:'MOTO',title:'挑战林海近路',race:'自由滑行',text:'按住油门飞过坡顶，落地前收油。从雪顶出发，也能在地图选「针叶林海」，换一条路线。',cfg:{course:'free',sport:'bike'}},
 {key:'wing',cn:'翼装',en:'WINGSUIT',title:'从冰谷穿过去',race:'翼装穿峡',text:'按住俯冲，松开拉平。六个光环至少穿过五个，转向要给自己留点余地。',cfg:{course:'glide',sport:'ski'}}
]
const theatre=get('cine'),film=get('reel'),lessMotion=matchMedia('(prefers-reduced-motion: reduce)')
let selectedIndex=0,entering=false,wasOpen=false,filmRaf=0,moving=!lessMotion.matches,instant=false
const tabs=menu.map((item,i)=>{
 const b=document.createElement('button')
 b.type='button';b.dataset.pick=item.key;b.innerHTML='<img alt=""><span><b></b><small></small></span><i>0'+(i+1)+'</i>'
 b.firstChild.src=stills[item.key];b.querySelector('b').textContent=item.cn;b.querySelector('small').textContent=item.race
 b.onclick=()=>selectMovie(i)
 get('sports-nav').append(b);return b
})
function syncPlay(){
 cancelAnimationFrame(filmRaf)
 const action=film.paused?'播放':'暂停'
 get('motion').textContent=action
 get('motion').setAttribute('aria-label',action+'片段')
 const tick=()=>{
   get('meter').style.transform='scaleX('+(film.duration?Math.min(1,film.currentTime/film.duration):0)+')'
   if(!film.paused&&theatre.open&&!document.hidden)filmRaf=requestAnimationFrame(tick)
 }
 tick()
}
function updateMovie(){
 if(theatre.open&&!document.hidden&&moving)film.play().catch(syncPlay)
 else film.pause()
 syncPlay()
}
function selectMovie(i){
 selectedIndex=i
 const item=menu[i]
 for(const [n,button] of tabs.entries())button.setAttribute('aria-pressed',String(n===i))
 get('serial').textContent='0'+(i+1)+'　/　'+item.en
 get('race-title').textContent=item.title
 get('proposal').textContent=item.cn+'　·　'+item.race+'　·　'+(item.cfg.scene==='blue'?'蓝调夜场':'暮光')
 get('tip').textContent=item.text
 film.pause();film.poster=stills[item.key];film.src=raceVideos[item.key]
 film.setAttribute('aria-label',item.cn+'游戏实录')
 film.muted=true;updateMovie()
}
film.onplay=film.onpause=film.onloadedmetadata=syncPlay
film.onerror=()=>{film.removeAttribute('src');get('motion').hidden=true}
film.onloadeddata=()=>{get('motion').hidden=false}
get('motion').onclick=()=>{moving=film.paused;updateMovie()}
lessMotion.addEventListener('change',e=>{moving=!e.matches;updateMovie()})
document.addEventListener('visibilitychange',updateMovie)
function showMovies(){
 if(entering||theatre.open)return
 if(phase==='playing')send('PAUSE')
 get('dismiss').hidden=!wasOpen
 theatre.showModal();selectMovie(selectedIndex)
 tabs[selectedIndex].focus({preventScroll:true})
}
theatre.oncancel=e=>{if(!wasOpen)e.preventDefault()}
theatre.onclose=()=>{film.pause();cancelAnimationFrame(filmRaf)}
get('dismiss').onclick=()=>theatre.close()
get('reopen').onclick=()=>{if(!busy)showMovies()}
async function chooseTrack(auto){
 if(entering||!pack||(!wasOpen&&frame))return
 entering=true
 theatre.close()
 const goal=configure(menu[selectedIndex].cfg,pack.game_config)
 if(['playing','paused'].includes(phase)&&!await ask()){entering=false;return}
 lastGround=goal.course==='glide'?'summit':goal.course
 wasOpen=true;instant=auto
 await mount(goal,false)
 entering=false
 if(!auto){get('sports').querySelector('[aria-pressed=true]').focus({preventScroll:true});window.scrollTo(0,0)}
}
get('launch').onclick=()=>chooseTrack(true)
get('change').onclick=()=>chooseTrack(false)
function readyToPlay(){
 if(!instant)return
 instant=false
 expand(true)
 showGame()
 send('RESTART')
}
async function startHere(){busy=false;showMovies()}

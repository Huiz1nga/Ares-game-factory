// Use media time, not a timer. Seeking, buffering, reduced-motion and replay
// therefore keep the button and the selected three gates together.
let cueRequest=0
function cueNow(){
 const n=Math.min(anchorTable.map.length-1,Math.round(Math.max(0,film.currentTime||0)*30))
 const [at,gate,last]=anchorTable.map[n]
 return {n,at,gate,last}
}
function paintCue(){
 const {gate,last}=cueNow()
 const label=last?'最后三门':'第 '+gate+' – '+(gate+2)+' 道'
 if(get('section').textContent!==label)get('section').textContent=label
}
function configureClip(item){
 const tour=item.key==='tour'
 get('join').hidden=!tour
 theatre.classList.toggle('combined',tour)
 get('launch').querySelector('span').textContent=tour?'跑全程':'试玩这条线'
 theatre.querySelector('.onair').lastChild.textContent=tour?' 团队 AI 实机示范':' 团队游戏实录'
 cancelAnimationFrame(cueRequest)
 if(tour){
   const draw=()=>{paintCue();if(theatre.open&&!document.hidden&&!film.paused)cueRequest=requestAnimationFrame(draw)}
   draw()
 }
}
film.addEventListener('play',()=>{
 if(selectedIndex===0){
   const tick=()=>{paintCue();if(theatre.open&&selectedIndex===0&&!film.paused)cueRequest=requestAnimationFrame(tick)}
   cancelAnimationFrame(cueRequest);tick()
 }
})
for(const event of ['pause','seeked','loadedmetadata'])film.addEventListener(event,()=>{if(selectedIndex===0)paintCue()})
get('join').onclick=()=>{
 if(!theatre.open||selectedIndex!==0||busy||entering)return
 film.pause()
 const {at}=cueNow()
 chooseTrack(true,{version:1,from:'team',at,cfg:anchorTable.cfg,log:anchorTable.log})
}

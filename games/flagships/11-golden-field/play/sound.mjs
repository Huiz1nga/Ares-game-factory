// No samples, network requests or microphone. All sounds are synthesized in the browser.
export function makeAudio(){
  let ac,master,noise,enabled=false,lastPop=-1,lastZap=-1
  const mix=(a,b,t)=>a+(b-a)*t
  function start(){
    if(!ac){
      ac=new AudioContext({latencyHint:'interactive'})
      master=ac.createGain()
      const limiter=ac.createDynamicsCompressor()
      limiter.threshold.value=-17;limiter.ratio.value=7;limiter.attack.value=.003
      master.connect(limiter).connect(ac.destination)
      noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.72),ac.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    return ac.resume()
  }
  function play(from,to,length,gain,kind='sine',delay=0){
    if(!enabled||!ac||ac.state!=='running')return
    const at=ac.currentTime+delay,node=ac.createGain()
    const hiss=kind==='noise'
    const src=hiss?ac.createBufferSource():ac.createOscillator(),osc=hiss?ac.createBiquadFilter():src
    if(hiss){src.buffer=noise;osc.type='lowpass';osc.Q.value=1.05;src.connect(osc)}else src.type=kind
    osc.frequency.setValueAtTime(from,at)
    osc.frequency.exponentialRampToValueAtTime(Math.max(16,to),at+length)
    osc.connect(node).connect(master)
    node.gain.setValueAtTime(.00001,at)
    node.gain.exponentialRampToValueAtTime(gain,at+.006)
    node.gain.exponentialRampToValueAtTime(.00001,at+length)
    src.start(at);src.stop(at+length+.02)
    src.onended=()=>{node.disconnect();osc.disconnect();src.disconnect()}
  }
  function bell(notes,len=.4){
    notes.forEach((f,i)=>{play(f,f*1.002,len,.15,'sine',i*.085);play(f*1.5,f*.98,len*.5,.041,'triangle',i*.085)})
  }
  async function toggle(){
    try{
      if(enabled){enabled=false;master.gain.setTargetAtTime(0,ac.currentTime,.02)}
      else{await start();enabled=true;master.gain.setTargetAtTime(.52,ac.currentTime,.012);bell([392,588])}
    }catch{enabled=false}
    return enabled
  }
  function event(e){
    if(!enabled)return
    const at=ac.currentTime
    switch(e.type){
      case 'rail':
        play(170,27,.68,.43);play(1154,66,.396,.21,'triangle');play(4500,80,.48,.26,'noise');play(237,41,.37,.17,'triangle',.094);break
      case 'prime':play(168,873,.385,.091,'triangle');play(486,2985,.343,.079,'noise');break
      case 'rocket':play(e.side?565:736,125,.221,.117,'triangle');play(4600,361,.335,.12,'noise');break
      case 'boomlet':play(160,42,.235,.16);play(2393,68,.33,.098,'noise');break
      case 'lock':bell([1235,1568],.149);break
      case 'sweep':play(317,e.stage===1?6440:4490,e.stage===2?.146:.109,.079,'noise');play(e.stage===1?238:163,63,.222,.084,'triangle');break
      case 'clang':{
        const v=e.stage===2?1.38:1
        play(239,31,.253,.29*v);play(5800,147,.26,.205*v,'noise')
        play(1369+e.stage*225,616,.15,.123,'triangle')
        play(146,39,.42,.186*v,'sine',.055)
        play(4420,850,.041,.143*v,'noise')
        play(e.stage===1?1716:2220,634,.136,.051,'triangle',.042)
        if(e.stage===2){play(96,36,.351,.218,'sine',.043);play(1790,175,.263,.134,'noise',.064)}
        else play(e.stage===1?866:536,221,.11,.068,'triangle',.022)
        break}
      case 'plant':play(132,45,.15,.111);play(1145,167,.167,.086,'noise');break
      case 'land':play(165,43,.233,.17);play(2243,176,.22,.112,'noise');break
      case 'step':play(133,37,.148,.061);play(743,179,.119,.052,'noise');break
      case 'resist':
        play(77,144,.38,.137,'triangle');play(741,1430,.276,.046,'noise');break
      case 'breakaway':
        play(410,95,.183,.14,'triangle');play(2977,560,.172,.105,'noise');break
      case 'silence':
        master.gain.cancelScheduledValues(at);master.gain.setTargetAtTime(.046,at,.026)
        master.gain.setTargetAtTime(.52,at+.182,.012);break
      case 'cut':
        play(191,33,.56,.415);play(6700,80,.34,.29,'noise');play(1320,62,.21,.13,'triangle')
        play(163,32,.63,.25,'sine',.089)
          play(91,28,.42,.34,'sine',.077);play(1781,71,.24,.19,'noise',.066)
          play(2776,876,.22,.093,'triangle',.153);break
      case 'flow':
        play(e.side?440:392,92,.108,.095,'triangle');play(4200,340,.105,.086,'noise');play(122,59,.13,.093);break
      case 'loaded':bell([660,990],.26);break
      case 'burst':{
        const f=e.powered?1:.52
        play(195,34,.59,.39*f);play(2400,80,.53,.23*f,'noise');play(1160,114,.31,.105*f,'triangle')
        if(e.powered){play(100,36,.63,.18,'sine',.09);play(8100,260,.43,.088,'noise',.046)}
        break}
      case 'break':{
        if(Number.isFinite(e.range)){
         const amp=.47+Math.max(0,1-e.range*.083)*.53
         play(140,32,.58,.365*amp);play(1870,50,.74,.273*amp,'noise')
         for(let i=0;i<4;i++)play(3900+i*405,122,.19,.088*amp,'noise',.037*i)
         break
        }
        if(at-lastPop<.1)return
        lastPop=at;play(e.kind==='boss'?176:136,31,.38,.24);play(1850,42,.53,.18,'noise');play(5000,190,.26,.06,'noise',.045);break}
      case 'windup':if(at-lastZap>.32){lastZap=at;play(247,494,.37,.068,'triangle')}break
      case 'lance':play(360,47,.47,.28,'triangle');play(4290,213,.45,.143,'noise');break
      case 'rivalDash':play(625,103,.235,.063,'noise');break
      case 'shift':play(183,49,.57,.21,'triangle');break
      case 'shatter':bell([833,1230,1640],.32);play(6615,993,.31,.064,'noise',.066);break
      case 'salvo':play(306,117,.25,.065,'triangle');break
      case 'guard':play(310,622,.36,.138);play(550,4100,.28,.034,'noise');break
      case 'return':bell(e.perfect?[740,1110,1480]:[586,880],.37);play(107,219,.2,.15);break
      case 'cancel':play(833,304,.132,.036);break
      case 'dash':play(1300,73,.34,.18,'noise');play(265,49,.22,.11,'triangle');break
      case 'damage':play(150,39,.32,.206,'triangle');play(860,62,.19,.21,'noise');break
      case 'repair':bell([523,784],.32);break
      case 'dock':bell([330,495,660,831],.55);break
      case 'link':bell([538,811,1076],.28);break
      case 'wave':bell([330,440,660],.47);break
      case 'won':bell([395,494,587,790,988,1174],.69);break
      case 'lost':bell([247,195,147,123],.65);break
    }
  }
  return {toggle,event,mute(paused){if(enabled){master.gain.cancelScheduledValues(ac.currentTime);master.gain.setTargetAtTime(mix(0,.52,+!paused),ac.currentTime,.025)}},dispose(){enabled=false;ac?.close().catch(()=>{})}}
}

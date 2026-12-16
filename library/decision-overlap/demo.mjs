import {pairs,observe,trial,send,inspect,defaults} from './probe.mjs'
import {actionsForPairs,overlapFor} from './index.mjs'
const $=id=>document.getElementById(id)
const put=(id,value)=>{$(id).textContent=value}
const examples={
 reinvest:{sides:['按 4 币成交','按 7 币成交'],host:'工坊 · 加入储备',go:'两边一起确认添炉',expect:'钱都够。先看储备，再试一次添炉。'},
 neighbor:{sides:['先建公园，再建住宅','先建住宅，再补公园'],host:'小城 · 加入工时',go:'两边照同一张图盖完',expect:'两座城已完全一样。接下来都再建一座公园、两栋住宅。'},
 bridge:{sides:['先踩住踏板','少走一步，没踩到'],host:'双桥 · 独立候选',go:'两边一起换人过桥',expect:'换到另一条路上的搭档，朝门走同样的步数。'}
}
let id,turns,plain=false,applied=false,trace
function describe(s){
 if(id==='reinvest')return s.cash+' 币 · '+(plain?'':s.balance+' 格储备 · ')+(s.level?'已添炉':s.blocked?'缺储备，未添炉':'炉子未升级')
 if(id==='neighbor')return s.people+' 人入住 · '+(plain?'':s.spent+'/'+s.limit+' 格工时 · ')+({playing:'可继续',won:'已达标',lost:'超支失败'})[s.status]
 const gate=1-trace.a.variant.before.active
 return (s.latched[gate]?'已通过':s.bumps?'被拦住':s.open[gate]?'桥已开':'桥未开')+' · 撞门 '+s.bumps+' 次 · 余 '+s.energy+' 步'
}
function render(){
 const data=examples[id],snaps=[]
 for(const [i,key] of ['a','b'].entries()){
   const scene=turns[i]
   scene.draw($(key).getContext('2d'))
   const s=inspect(id,scene.snapshot())
   snaps.push(s)
   put(key+'-result',describe(s))
 }
 const [a,b]=snaps
 const result=id==='reinvest'?(a.level!==b.level?'甲用储备添炉，乙钱更多，却需要再按低价卖一次。':'关掉储备后，两边都能添炉。'):
   id==='neighbor'?(a.status===b.status?'关掉工时后，同样的布局都能达标。':'相同的布局和人口，乙超支 1 格。后来补公园也追不回开销。'):
   a.bumps!==b.bumps?'甲已通行。乙得先换回第一位，补踩踏板再来。':'请核对桥的状态。'
 put('outcome',applied?result:data.expect)
 $('same').disabled=applied
 $('before').disabled=!applied
}
function reset(){
 const ex=examples[id],proposal=overlapFor(...pairs[id]).proposal
 applied=false
 put('title',proposal.name)
 put('host',plain?'原局 · 移除附加规则':ex.host)
 put('effect',plain?(id==='neighbor'?'原局只检查入住人数，先后顺序不再计入工时。':'原局按现金和库存条件判断能否添炉，报价不会消耗储备。'):proposal.effect)
 put('detail',proposal.loss)
 put('left',ex.sides[0]);put('right',ex.sides[1]);put('same',ex.go)
 $('ordinary').hidden=id==='bridge'
 put('ordinary',plain?'加回规则':'对照普通局')
 turns=[trace.a,trace.b].map(x=>{
   const scene=trial(id,defaults,plain)
   send(scene,x.tape.prior)
   return scene
 })
 render()
}
function select(next){
 id=next;plain=false;trace=observe(id)
 for(const button of document.querySelectorAll('[data-case]'))button.setAttribute('aria-pressed',String(button.dataset.case===id))
 $('first').value=pairs[id][0];$('second').value=pairs[id][1]
 refresh();reset()
}
$('same').onclick=()=>{
 if(applied)return
 for(const scene of turns)send(scene,trace.a.tape.common)
 applied=true
 render()
}
$('before').onclick=reset
$('ordinary').onclick=()=>{plain=!plain;reset()}
for(const b of document.querySelectorAll('[data-case]'))b.onclick=()=>select(b.dataset.case)
for(const name of ['first','second']){
 for(const a of actionsForPairs)$(name).add(new Option(a.text+(a.candidate?'（候选）':''),a.code))
 $(name).onchange=refresh
}
$('swap').onclick=()=>{const old=$('first').value;$('first').value=$('second').value;$('second').value=old;refresh()}
function refresh(){
 const v=overlapFor($('first').value,$('second').value)
 put('status',({rule:'可以借一个规则',candidate:'需改用候选场景',rebuild:'需要补做场景或规则',same:'重复动作',reorder:'请先确认顺序',stages:'仅建议分关',unknown:'未收录'})[v.status])
 put('reply',v.ask+' '+v.reason)
 put('limit',v.proposal?.loss||'上方仍是原实验，不会自动切换。')
 $('open').hidden=!['rule','candidate'].includes(v.status)
 $('open').onclick=()=>{
   if($('open').hidden)return
   select(v.proposal.id);$('stage').scrollIntoView({block:'start'})
 }
}
select('reinvest')

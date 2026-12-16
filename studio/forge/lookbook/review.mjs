const $=id=>document.getElementById(id)
const descriptors={
  expedition:{
    labels:['载重','日月贝','换潮'],
    scenes:['沉楼的檐角','冰洞的拱顶','沉入海中的引水渠','海底弧廊'],
    lead:'潜水时，鳐鱼会随你的位置偏移。',
    tip:'两座带亮边的礁柱会挡路。远处的剪影可以穿过。'
  },
  collect:{
    labels:['摆放','排架','配对'],
    scenes:['莲叶漆案','裂冰桌面','织毯长案','斜面反光'],
    lead:'每收好一件，窗外的信使就会换位置。',
    tip:'只看桌上的格子和发光的目标。桌布纹样不提示落点。'
  },
  story:{
    labels:['信任','寻信','补给'],
    scenes:['花枝与莲汀','晶峡与浮冰','沙港水渠','霓虹夜港'],
    lead:'看两位收信人身后的岸线。送信和收到回复时，空中的信使会移动。',
    tip:'在下方两封信之间做选择，背景不提示选项的后果。'
  },
  quest:{
    labels:['远行','伙伴','训练'],
    scenes:['莲池花坞','峡谷冰川','拱桥沙谷','海月街灯'],
    lead:'看两位伙伴之间的远景。出发后，岸线和山谷会随队伍移动。',
    tip:'可踩的平台、果子和星星仍在近处。远景的建筑不能落脚。'
  }
}
const mirror=$('other').getContext('2d',{alpha:false})
const engineButtons=[...$('engines').querySelectorAll('button')]
let engine='expedition',side='b',player,pair,mainContext,applied
const settings=()=>({engine,world:$('world').value,pattern:$('pattern').value,
  feel:'flow',difficulty:'normal',target:5,seed:467,...$('look').value?{look:$('look').value}:{}})
function labels(){
  const b=side==='b'
  $('tag').textContent=b?'B':'A'
  $('otherTag').textContent=b?'A':'B'
  $('playing').textContent=b?'纸景构图':'现有构图'
  $('watching').textContent=!applied?'未启用纸景':b?'现有构图':'纸景构图'
  $('swap').disabled=!applied
}
function render(ctx){
  mainContext=ctx
  const b=side==='b'
  const read=pair.drawBoth(b?mirror:ctx,b?ctx:mirror)
  if(read.applied!==applied){
    applied=read.applied
    if(!applied)side='a'
    labels()
    const d=descriptors[engine]
    $('location').textContent=applied?pair.summary:'此环境未能绘制纸景'
    $('note').textContent=applied?'留意'+d.scenes[$('world').selectedIndex]+'。'+d.lead:'两边均显示现有构图。请使用支持离屏画布的新版浏览器。'
    $('tip').textContent=applied?d.tip:''
  }
  const target=$('aid').querySelector('strong')
  if(target.textContent!==read.notice){
    target.textContent=read.notice
    $('aid').hidden=!read.notice
  }
}
function mount(){
  player?.destroy()
  applied=undefined
  const config=settings()
  pair=createPair(config,{create:games[engine],decorate,craft:sceneCraft,signal:createSignalAid,
    still:matchMedia('(prefers-reduced-motion: reduce)').matches})
  player=mountPlayer($('mount'),()=>({...pair,draw:render}),config,engine==='expedition'?dive:createGestures)
}
function changeEngine(key){
  engine=key
  for(const button of engineButtons)button.setAttribute('aria-pressed',String(button.dataset.engine===engine))
  $('pattern').replaceChildren(...descriptors[engine].labels.map((label,i)=>new Option(label,['sweep','switch','pulse'][i])))
  mount()
}
for(const button of engineButtons)button.onclick=()=>{if(button.dataset.engine!==engine)changeEngine(button.dataset.engine)}
for(const id of ['world','pattern','look'])$(id).onchange=mount
// A pointer may swap while playing. Keyboard focus leaving the player pauses
// its clock by design. Paused comparisons remain unobscured.
$('swap').onpointerdown=e=>{if(e.isPrimary&&e.button===0)e.preventDefault()}
$('swap').onclick=()=>{
  if(!applied)return
  side=side==='b'?'a':'b'
  labels();render(mainContext)
}
changeEngine(engine)

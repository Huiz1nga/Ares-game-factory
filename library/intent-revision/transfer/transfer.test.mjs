import test from 'node:test'
import assert from 'node:assert/strict'
import {reviseIntent} from '../index.mjs'
import {scopeIntent} from '../../intent-scope/index.mjs'

function pair(raw){
 const r=reviseIntent(raw),p=scopeIntent(raw)
 for(const f of r.roles){
   assert.equal(raw.slice(f.start,f.end),f.text,raw)
   assert.ok(raw.includes(f.source),raw)
 }
 let prev=0
 for(const f of p.parts){
   assert.equal(raw.slice(f.start,f.end),f.text,raw)
   assert.ok(f.start>=prev&&f.end>f.start,raw)
   prev=f.end
 }
 if(r.unresolved.length)assert.equal(r.text,raw)
 return {r,p}
}
function expect(raw,positive,excluded,background=[]){
 const {r,p}=pair(raw)
 assert.deepEqual(r.unresolved,[],raw)
 const direct=p.keep.join('，'),after=scopeIntent(r.text).keep.join('，')
 for(const text of [r.text,direct,after]){
   for(const token of positive)assert.ok(text.includes(token),raw+' 丢了 '+token+' → '+text)
   for(const token of excluded.concat(background))assert.ok(!text.includes(token),raw+' 误收 '+token+' → '+text)
 }
 for(const item of excluded){
   assert.ok(r.avoid.some(s=>s.includes(item)),raw+' 改口未排除 '+item)
   assert.ok(p.avoid.some(s=>s.includes(item)),raw+' 分句未排除 '+item)
 }
 for(const token of background){
   assert.ok(r.roles.some(f=>f.kind==='only'&&f.slot===1&&f.text.includes(token)),raw)
   assert.ok(p.parts.some(f=>f.stance==='context'&&f.role==='art'&&f.text.includes(token)),raw)
   assert.ok(!r.avoid.some(x=>x.includes(token)),raw)
 }
 return {r,p}
}

test('后置撤回只限点名对象，重名跨格时停下',()=>{
 expect('手感想柔和，把颗粒感都撤了，继续做扎染',['柔和','扎染'],['颗粒感'])
 expect('邮票和相框都撤了，我要亲自摆灯',['亲自摆灯'],['邮票','相框'])
 expect('撤掉记分条，保留打磨木片',['打磨木片'],['记分条'])
 const {r,p}=pair('画面用《🌛，都撤了》，玩法用《🌛，都撤了》，把《🌛，都撤了》都撤了')
 assert.ok(r.unresolved.length)
 assert.equal(p.kind,'scope')
 const v=pair('给我落日。等下，落日作废，改用晨雾')
 assert.deepEqual(v.r.discarded,['落日'])
 assert.ok(v.r.text.includes('晨雾')&&!v.r.text.includes('落日'))
 assert.ok(v.p.keep.every(t=>!t.includes('落日')))
})
test('正向与排除的顺序、跨句、连续禁止、无标点',()=>{
 for(const verb of ['亲自抛锚','自己决定售价','自己调整灯光','亲手打磨镜片']){
   for(const bad of ['排行榜','自动收货','计步','每日任务']){
     for(const sep of ['。','，','；','','\n']){
       expect('我要'+verb+sep+'别加'+bad,[verb],[bad])
       expect('没打算'+bad+sep+'我要'+verb,[verb],[bad])
     }
   }
 }
 expect('不想自动整理让我自己选位置',['自己选位置'],['自动整理'])
 expect('我没打算开店也没打算收钱，我自己选商品',['自己选商品'],['开店','收钱'])
 expect('我要选方向别代走别自动转向',['选方向'],['代走','自动转向'])
 expect('我想自己调光但我没打算摄影',['自己调光'],['摄影'])
 expect('我要我自己上色，贴纸不拿来交易',['上色'],['交易'])
})
test('纠正意见与双重否定分开，不能把“我自己”从否定中截出来',()=>{
 expect('不是要你指定灯位是要我自己选位置',['我自己选位置'],['指定灯位'])
 expect('我说的调度不是排队，而是我亲自指定停靠顺序',['亲自指定停靠顺序'],['排队'])
 expect('我没打算撞球是想摆桌子',['摆桌子'],['撞球'])
 expect('画出航线，别让我自己飞',['画出航线'],['自己飞'])
 expect('想看光线变化，不是要我自己驾驶列车',['光线变化'],['自己驾驶列车'])
 expect('我想看天色而不是收银',['看天色'],['收银'])
 for(const raw of ['不是说不要风声，是想小一点','不要因为有掌声就不让我表演','不要因为有跳板就禁掉所有跳跃','别把我画的标记撤掉','全程不能飞，又必须亲自飞过高墙']){
   const {r,p}=pair(raw)
   assert.ok(r.unresolved.length,raw)
   assert.ok(p.uncertain.length,raw)
 }
})
test('否定的是推导出的机制，理由不作为动作',()=>{
 expect('不要因为有橱窗就让我报价，我自己设计灯牌',['自己设计灯牌'],['报价'])
 expect('我想自己选路线不要因为有鼓声就改成音游',['自己选路线'],['音游'])
 expect('别因为岸上有车，就让我驾驶。我亲自搬货',['亲自搬货'],['驾驶'])
 expect('手动扭开瓶盖。不要因为有《小船就出发》就改成划船',['扭开瓶盖'],['划船'])
})
test('摆设、材料、背景与实际操作各留原始片段',()=>{
 expect('车票只做背景和材料，我亲自归位书本',['归位书本'],[],['车票'])
 expect('路边有扳手和尺子，都是摆设。我要亲手制作香囊',['亲手制作香囊'],[],['扳手','尺子'])
 expect('鸽子当背景就行。只想练瞄准，不需要分享',['练瞄准'],['分享'],['鸽子'])
 expect('树叶拼成的小船摆在柜台上，我自己决定售价',['小船摆在柜台上','决定售价'],[],['树叶'])
 expect('手鼓只是装饰，海螺只当材料，我要自己调好灯光',['调好灯光'],[],['手鼓','海螺'])
 const {r}=pair('印章只作装饰，我亲手把印章盖在卡片上')
 assert.ok(r.text.includes('把印章盖在卡片上'))
 assert.deepEqual(r.avoid,[])
})
test('局内操作、本人制作与原话引用不得当成作者排除',()=>{
 for(const raw of ['我要自己拿贝壳做材料','我想亲手把标牌撤掉','我想给车站设计背景','让玩家把陶器当作材料','玩家把指示标撤掉才算成功','我想亲手摆设装饰品','路标上写着《别撤掉计时，都是摆设》']){
   const {r,p}=pair(raw)
   assert.equal(r.text,raw)
   assert.deepEqual(r.avoid,[])
   assert.deepEqual(p.avoid,[])
   assert.ok(p.keep.length)
 }
 const q=scopeIntent('每回合我要决定卖掉瓷瓶还是留在仓库')
 assert.equal(q.keep.length,1)
 assert.equal(q.kind,'none')
 expect('核对票据，排除日期不符的车票，没打算售票',['核对票据','排除日期不符的车票'],['售票'])
 expect('按久了也不要蓄力。只想轻点起跳',['轻点起跳'],['蓄力'])
})
test('跨句改口仍保留背景和其他禁用项',()=>{
 const {r}=pair('原来两款不动。别加体力条，先织围巾，画面参考《落日》。算了，改成雕茶壶')
 assert.deepEqual(r.unresolved,[])
 assert.ok(r.roles.some(f=>f.kind==='preserve'))
 assert.deepEqual(r.avoid,['加体力条'])
 assert.deepEqual(r.discarded,['织围巾'])
 assert.ok(r.text.includes('雕茶壶')&&r.text.includes('《落日》'))
})


test('有明确本人操作时，区分委托限制与替作者选择设计',()=>{
 expect('我想用灯笼只当背景，我要自己决定何时停船',['决定何时停船'],[],['灯笼'])
 expect('不要替我操作，我要自己选择货架位置',['选择货架位置'],['替我操作'])
 assert.ok(reviseIntent('别替我选玩法').unresolved.length)
 const {r,p}=pair('画面不是印花是剪纸')
 assert.ok(r.text.includes('剪纸')&&!r.text.includes('印花'))
 assert.ok(r.roles.some(f=>f.kind==='avoid'&&f.text==='印花'&&f.slot===1))
 assert.ok(p.parts.some(f=>f.stance==='avoid'&&f.text==='印花'&&f.role==='art'))
 assert.ok(p.parts.some(f=>f.stance==='keep'&&f.text==='剪纸'&&f.role==='art'))
})


test('长句边界与重复开头不引发多义前缀回溯',()=>{
 for(const word of ['我','要','我要','还是','请把','我想','只想','想选','没打算','别','不要','只','亲自','做','不','仅','和','我来','要我','只有','我希望','都是','不是']){
   pair(word.repeat(Math.floor(1194/word.length))+'撤掉')
 }
})

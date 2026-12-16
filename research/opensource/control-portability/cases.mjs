import {compare,record,pack,unpack} from './index.mjs'

const basic={pattern:'pulse',world:'alpine',feel:'snap',seed:42,difficulty:'normal',target:5}
const recipe=engine=>({engine,...basic})
const fruit={...recipe('workshop'),feel:'weight'}
const guard={...recipe('survive'),seed:4,pattern:'switch',world:'dusk',target:7}

// 只在首单后插入五键。两段对照只更改同一帧的动作位，时长相同。
function shift(release){
  const first=record(fruit),masks=unpack(first.tape)
  masks.splice(first.events[0].tick,0,release?0:16,18,...Array(5).fill(0),1,...Array(19).fill(0))
  return {recipe:{version:1,applied:fruit},change:{feel:'snap'},options:{tape:pack(masks),budget:4}}
}
const mass=engine=>({recipe:{status:'ready',config:recipe(engine)},change:{feel:'weight'},options:{budget:6}})
const danger=budget=>({recipe:guard,change:{difficulty:'hard'},options:{budget,horizon:1500}})
export const sample=shift(true)
export const requests=[
  ['shift','采果 · 松手再按','第一单后松开动作一帧，接着向右并按动作。六帧后往左。对照下一例，只有这一帧的动作键不同。',sample],
  ['held','采果 · 一直按住','第一单后动作键不松开。相邻的右移动作不再构成新的按下，看看精酿有没有被买下。',shift(false)],
  ['four','生存 · 试四次','增加难度，先让四种控制方式各走一局。没有找到胜局时，观察第五次试验会怎样。',danger(4)],
  ['five','生存 · 试五次','前四次与上一例完全一样。第五种控制会在距离过近时闪避，仍然沿用护盾路线。',danger(5)],
  ['orchard','采果 · 改惯性','交单前必须到位。惯性手感移动更久，按原节奏换站可能取消已排队的操作。',mass('workshop')],
  ['path','远行 · 改惯性','每段都看经过哪边、是否补给。按原方向序列走，观察油量耗尽前是否到站。',mass('traverse')],
  ['growth','生存 · 改惯性','原来依靠护盾过关。方向相同，速度变化后还会碰到相同的成长点吗？',mass('survive')],
  ['light','远行 · 换地域','只看公开的运动与补给指标。即使这些数值没变，也不能用来证明画面相同。',{...mass('traverse'),change:{world:'dusk'},options:{budget:4}}],
  ['short','采果 · 输入太短','只给一帧按键，原版尚未取得胜利。先补足可过关的原输入，再比较改动。',{...mass('workshop'),options:{tape:[[16,1]],budget:4}}]
]
export function runCases(){
  return requests.map(([id,title,note,{recipe,change,options}])=>({id,title,note,result:compare(recipe,change,options)}))
}

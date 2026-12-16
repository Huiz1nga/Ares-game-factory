// 运行 node demo.mjs 依次查看八组机制。仅示范合成数据，固定可重放。
import {coachNext,buildCourse,buildDetour,touchIntent,reachCue,settleLot,routeBatch,
        judgePhrase,prepareTrail} from './algorithms.mjs'

const fail={finished:true,won:false,reason:'timing',accuracy:.3}
console.log('同一时机连续失误',coachNext([fail,fail]))

const seed=2813
const boards=[buildCourse(seed),...[0,2,4].map(k=>buildDetour(seed,k))]
console.log('同一随机种子',seed,'，# 是墙，· 是一条最短路，S 和 G 是起点与终点')
console.log(boards.map(b=>b.steps+' 步').join('       '))
for(let y=0;y<6;y++){
  console.log(boards.map(b=>[...b.rows[y]].map((v,x)=>
    v==='.'?(b.path.includes(y*9+x)?'·':' '):v).join('')).join('   '))
}

const gesture=touchIntent(null,{type:'start',id:1,x:16,y:20,ms:50})
for(const ms of [150,250]){
  console.log('右划 40 CSS px 用时',ms-50,'ms',touchIntent(gesture.state,
    {type:'end',id:1,x:56,y:20,ms}).action)
}

let visible=false
for(const d of [130,120,130,61,60]){
  const result=reachCue(d,0,visible)
  console.log('物件距离',d,'px',result)
  visible=result.visible
}

const order={id:1,price:5,count:3,bonusBp:5000,ok:true}
const first=settleLot({coins:0,quota:2,last:0},order)
console.log('三件有两件加价',first.paid,'币，重复结算增加',settleLot(first.ledger,order).paid,'币')
console.log('仓满回退，中路堵塞',routeBatch({items:['梨'],cursor:1},['米','茶','桃'],[1,0,1],{capacity:3,rate:2}))

const rhythm=[[0,80],[450,870]]
console.log('整句偏移',judgePhrase(rhythm,[[300,380],[750,1170]]))
console.log('长音提前释放',judgePhrase(rhythm,[[300,380],[750,950]]))
console.log('两段长度为 3 和 9 的折线中点',prepareTrail([[0,0],[3,0],[3,9]]).at(.5))

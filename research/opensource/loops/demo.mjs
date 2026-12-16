import {dispatch,freight,bounce,calendar,drift,perform} from './index.mjs'
const A=dispatch(['rush','clear','rush','regular'])
const B=dispatch(['clear','rush','clear','regular'])
const results={
  dispatch:{A,B},
  linked:{A:freight(A.firstFree),B:freight(B.firstFree)},
  freight:{A:freight(1,{waitFull:true}),B:freight(1),C:freight(1,{path:'free'}),D:freight(1,{path:'free',slow:0})},
  bounce:{A:bounce(0),B:bounce(1),C:bounce(-1)},
  calendar:{A:calendar(['meet','work','rest','work']),B:calendar(['work','meet','rest','work'])},
  drift:{A:drift(30),B:drift(60),C:drift(120),D:drift(72,{energy:4,target:1.6})},
  perform:{A:perform([[400,450],[800,1109],[1600,1650]]),
    B:perform([[400,450],[800,1110],[1600,1650]]),C:perform([])}
}
console.log(JSON.stringify(results,null,2))

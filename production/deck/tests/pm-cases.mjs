// review-03 公开回归题。仅合成演练。
import {chooseGame} from '../../choice.mjs'
export const first={text:'想做一条水墨邮路，边走边改一副牌，投递五封信。高风阻，失误即结束。',picks:[]}
export const second={text:'我还没想好，选航道控速度穿过三个光环，或者组牌送三件快递。先做其中一个，薄荷绿，允许重选一次。',picks:[]}
export const online={text:first.text+'必须让两台手机实时联机，共用一副牌，同步结算，单人版不要。',picks:[]}
export function packet(original,choice=null) {
  const result=chooseGame(original,choice)
  return {...result.input,original:result.original,choice:result.choice}
}
export const cases=[
  {name:'A',original:first,choice:null,params:{palette:'ink',target:5,pace:'brisk',forgiving:false},patch:{pace:'calm'}},
  {name:'B',original:second,choice:'deck',params:{palette:'mint',target:3,pace:'calm',forgiving:true},patch:{forgiving:false}}
]

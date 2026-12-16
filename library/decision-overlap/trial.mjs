// Optional local experiment only. No DOM and no changes to the public scene factories.
import {confirmedPair} from './index.mjs'
import {createScene as shop} from '../../production/forge/workshop/index.mjs'
import {createScene as city} from '../../production/forge/settle/index.mjs'
import {createScene as relay} from '../../production/forge/relay/index.mjs'
import {wrapGuest,guestFor} from '../../production/variants/guest/index.mjs'
import {wrapAftermath,aftermathFor} from '../../production/variants/aftermath/index.mjs'
const factories={guest:wrapGuest(city),aftermath:wrapAftermath(shop),candidate:relay}
export function createPairTrial(first,second,config,consent){
 const p=confirmedPair(first,second,consent)
 const {engine,pattern,world,feel,difficulty,seed,target,challenge}=config||{}
 const options={engine,pattern,world,feel,difficulty,seed,target}
 if(engine+'.'+pattern!==p.owner||![3,5,7].includes(target)||!['easy','normal','hard'].includes(difficulty)||
  !['alpine','ink','neon','dusk'].includes(world)||!['weight','snap','flow'].includes(feel)||!Number.isInteger(seed)||seed<1||seed>9999)
  throw new RangeError('场景或参数不属于已核验范围。')
 if(Object.keys(config).some(k=>!Object.hasOwn(options,k)&&k!=='challenge')||
    (challenge!=null&&(p.adapter==='candidate'||challenge!==p.adapter)))throw new RangeError('请先处理其他修改或已有挑战，不能静默覆盖。')
 if(p.adapter!=='candidate'){
   const spec=(p.adapter==='guest'?guestFor:aftermathFor)(options)
   if(!spec)throw new RangeError('当前版本没有这条规则。')
   options.challenge=p.adapter
 }
 return factories[p.adapter](options)
}

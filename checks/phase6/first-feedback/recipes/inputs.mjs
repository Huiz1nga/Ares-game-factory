import {makeDemo} from '../../../../studio/forge/lens/index.mjs'
import {demonstrate} from '../harness/examples.mjs'

const stepMs=1000/60
const names=['left','right','up','down','action']
const table=Array.from({length:32},(_,m)=>Object.fromEntries(names.map((k,i)=>[k,!!(m&(1<<i))])))
export const pad=mask=>table[mask]
export const buttons=mask=>names.filter(k=>pad(mask)[k])
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const only=(v,keys)=>isObject(v)&&Object.keys(v).every(k=>keys.includes(k))
function requireThat(ok){if(!ok)throw Error('invalid-recording')}
function mask(keys){
  requireThat(only(keys,names)&&Object.values(keys).every(x=>typeof x==='boolean'))
  return names.reduce((m,k,i)=>keys[k]?m|(1<<i):m,0)
}

// A recording is the digital pad sampled by the player, before clockRate and
// edge buffering. A highlight's simulation ticks have a different timebase.
function recording(source){
  const list=Array.isArray(source)?{hz:60,inputs:source}:source
  requireThat(only(list,['clock','hz','inputs','runs','samples']))
  const kind=['inputs','runs','samples'].filter(k=>Object.hasOwn(list,k))
  requireThat(kind.length===1&&Array.isArray(list[kind[0]]))
  requireThat(list.clock===undefined||list.clock==='player')
  if(kind[0]==='samples')requireThat(!Object.hasOwn(list,'hz'))
  else if(kind[0]==='runs')requireThat(list.clock==='player'&&list.hz===60)
  else requireThat(list.hz===undefined||list.hz===60)
  const frames=[]
  function add(m,n=1,ms=stepMs){
    requireThat(Number.isInteger(m)&&m>=0&&m<32&&Number.isSafeInteger(n)&&n>0)
    requireThat(Number.isFinite(ms)&&ms>=0&&ms<=Number.MAX_SAFE_INTEGER/108000)
    // Reject the entire file up front on overflow. Never grade a prefix.
    requireThat(frames.length+n<=108000)
    const sample={mask:m,elapsedMs:ms}
    for(let i=0;i<n;i++)frames.push(sample)
  }
  for(const row of list[kind[0]]){
    if(kind[0]==='samples'){
      requireThat(only(row,['elapsedMs','keys'])&&Object.hasOwn(row,'elapsedMs'))
      add(mask(row.keys),1,row.elapsedMs)
    }else if(kind[0]==='runs'){
      requireThat(Array.isArray(row)&&row.length===2)
      add(row[0],row[1])
    }else if(isObject(row)&&Object.hasOwn(row,'frames')){
      requireThat(only(row,['frames','keys']))
      add(mask(row.keys),row.frames)
    }else add(mask(row))
  }
  return {length:frames.length,sample:t=>frames[t],clock:kind[0]==='samples'?'elapsedMs':'60Hz'}
}

// Both long strategies follow visible public cues. Each has a natural terminal
// condition (market closes, track ends or the scene reaches won/lost).
function keysForRound(c,t,s){
  if(c.engine==='workshop'){
    if(s.move||t%6)return {}
    const key=s.recommended===s.selected?(s.available[s.selected]?'action':null):
      s.recommended>s.selected?'right':'left'
    return key?{[key]:true}:{}
  }
  if(c.engine==='pulse'){
    const n=s.next
    return n&&n.ticksUntil<=1&&(c.pattern==='sweep'?n.releaseInTicks>1:n.ticksUntil===1)?{[n.key]:true}:{}
  }
  throw Error('no-strategy')
}

export function sourceFor(c,input,mode){
  const lens=makeDemo(c)
  if(input!==undefined){
    if(mode!=='auto')throw Error('invalid-recording')
    return {...recording(input),lens,kind:'provided',guide:'只复放所给按键'}
  }
  if(mode==='lens'){
    if(!lens)throw Error('no-strategy')
    return {lens,kind:'lens',guide:lens.guide,clock:'60Hz',length:lens.frames,
      sample:t=>({mask:mask(lens.keys(t)),elapsedMs:stepMs})}
  }
  if(mode!=='auto')throw Error('no-strategy')
  if(['workshop','pulse'].includes(c.engine)){
    return {lens,kind:'round',clock:'60Hz',length:null,
      guide:c.engine==='workshop'?'照工位提示采集、加工、交小单，必要时扩建':'按公开落点接音符，长音在尾端松手',
      sample:(t,s)=>({mask:mask(keysForRound(c,t,s)),elapsedMs:stepMs})}
  }
  const {inputs}=demonstrate(c)
  return {...recording(inputs),lens,kind:'opening',guide:'复用公开首步示范，首分后松手，观察窗口仅覆盖开局'}
}

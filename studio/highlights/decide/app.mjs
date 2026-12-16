import {showChoices} from './screen.mjs'
import {programs} from './programs.mjs'
const params=new URLSearchParams(location.search)
async function act(key,item){
  if(!programs.includes(item))return
  if(key==='save'){
    // Playing or choosing a side should not wait for the whole export graph.
    const [{starts},{makePortable}]=await Promise.all([import('../portable/choice/start.mjs'),import('../portable/index.mjs')])
    const stage=starts[item.id]
    const file=await makePortable(stage.recipe,undefined,{point:stage.point,ticket:item.ticket})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([file.html],{type:'text/html'}))
    a.download='造场-'+item.title+'-挑战版.html'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
    return
  }
  history.replaceState(null,'','?piece='+item.id)
  const path='/studio/forge/'
  if(key==='desk'||key==='inbox'){location.assign(path+(key==='inbox'?'?inbox=1':''));return}
  location.assign(path+'?stage='+item.id+(key==='play'?'':'&choose='+key))
}
showChoices(programs,act,params.get('piece'))

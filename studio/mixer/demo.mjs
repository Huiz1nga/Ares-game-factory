import {games} from '../../library/database.mjs'
import {mountMixer} from './index.mjs'

const el=id=>document.getElementById(id)
const dialog=el('demo')
let dispose
function open() {
  el('result').textContent=''
  dialog.showModal()
  dispose=mountMixer(el('slot'),{
    games,
    onAccept(input) {
      dialog.close()
      el('result').textContent=JSON.stringify(input)
    },
    onCancel() {
      dialog.close()
      el('result').textContent='已取消'
    }
  })
}
dialog.addEventListener('close',()=>dispose?.())
el('theme').onclick=()=>{
  const paper=document.documentElement.dataset.theme!=='paper'
  document.documentElement.dataset.theme=paper?'paper':'night'
  el('theme').textContent=paper?'切到深色':'切到浅色'
}
el('open').onclick=open
open()

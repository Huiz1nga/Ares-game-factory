// HTTP edition. Only our static modules execute here. The HTML of the original
// attachment is neither parsed as markup nor mounted as an iframe.
import {reopenPortable} from '../highlights/portable/index.mjs'
import {portableEditor,installQuestChoices,revisionTag,targetLabel} from '../highlights/portable/editor.mjs'
import {batonKit,mountBaton} from '../highlights/portable/baton.mjs'
import {choicesFor} from '../highlights/portable/choice/index.mjs'
import {receiptFor,receiptLine} from '../highlights/portable/notice.mjs'
import {wrapGoal} from '../../production/goals/index.mjs'
import {decorate} from './finish.mjs'
import {questScreen} from './visual-choice/screen.mjs'
import {withQuestArt} from './visual-choice/live/draw.mjs'
import {mountPlayer} from './host-player.mjs'
import {createGestures} from './controls.mjs'
import {openingPrompt} from './first-prompt/index.mjs'

let initialized=false
window.startReturned=async text=>{
  if(window.parent===window||initialized)throw Error('启动方式不正确。')
  initialized=true
  const {html,config}=await reopenPortable(text)
  const {createScene}=await import('../../production/forge/'+config.engine+'/index.mjs')
  const quest=config.engine==='quest'
  const scene=wrapGoal(createScene)
  const create=decorate(quest?withQuestArt(scene,questScreen()):scene)
  // Preserve the self-contained file for the next export, never attach its
  // executable scripts or CSP. Only re-generated UI and typed data are mounted.
  const doc=new DOMParser().parseFromString(html,'text/html')
  const template=doc.documentElement.cloneNode(true)
  for(const style of doc.head.querySelectorAll('style'))document.head.append(style.cloneNode(true))
  const main=doc.querySelector('main').cloneNode(true)
  main.querySelectorAll('script').forEach(script=>script.remove())
  document.body.replaceChildren(main,...Array.from(doc.querySelectorAll('script[type="application/json"]'),node=>node.cloneNode(true)))
  portableEditor(create,mountPlayer,createGestures,openingPrompt,revisionTag,targetLabel,receiptFor,receiptLine,batonKit,mountBaton,
    {template,art:quest?installQuestChoices:null},choicesFor(config))
}

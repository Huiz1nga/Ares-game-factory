// 只在候选页的播放器挂载后调用。将直接点按反馈锚定在画布上，保留原有画布和事件监听。
export function touchCopy(root){
  if(!root)return
  const canvas=root.querySelector('canvas'),dot=root.querySelector('.zctap')
  if(canvas&&dot&&!canvas.closest('.zc-visual-surface')){
    const surface=document.createElement('div')
    surface.className='zc-visual-surface'
    canvas.before(surface)
    surface.append(canvas,dot)
  }
  if(!matchMedia('(pointer:coarse)').matches)return
  const hint=root.querySelector('[data-instructions]'),action=root.querySelector('[data-key=action]')?.textContent.trim()
  if(!hint||!action)return
  const input=hint.textContent
  let out=input.replaceAll('空格'+action,'点「'+action+'」').replaceAll('空格','点「'+action+'」')
  out=out.replaceAll('按住动作键','按住「'+action+'」').replaceAll('左键退回','点左箭头退回')
  out=out.replace(/(按住|轻按一次|按一下|按)点「/g,'$1「')
  if(action==='撤销')out+='，长按重来'
  hint.textContent=out
}

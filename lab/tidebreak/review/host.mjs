const frame=document.querySelector('iframe')
window.journal=[]
addEventListener('message',e=>{
  if(e.source!==frame.contentWindow||e.origin!==location.origin)return
  window.journal.push(e.data)
})
frame.src='../play/'
window.transmit=m=>frame.contentWindow.postMessage(m,location.origin)

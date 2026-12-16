 // The standalone download template contains no host launcher. Its default
 // configuration is constant in the platform build. The host sets the real one.
 const styleBlock=html.match(/<style>([\s\S]*?)<\/style>/)[1]
 const engine=html.match(/<script>(window\.ALPINE_PACKED=true;[\s\S]*)<\/script>/)[1]
 const sentinel='<!--alpine-config-->'
 html=html.replace('<style>','<style id="trail-style">')
   .replace('<script>window.ALPINE_PACKED=true;','<script id="trail-engine">window.ALPINE_PACKED=true;')
   .replace(sentinel,sentinel+'<script type="text/plain" id="trail-shell">%%SHELL%%</script>')
 const frame=html.replace(styleBlock,'%%STYLE%%').replace(engine,'%%CODE%%')
   .replace('id="trail-run" type="application/json">{}</script>','id="trail-run" type="application/json">%%PASS%%</script>')
 for(const token of ['CODE','PASS','STYLE','SHELL']){
   if(frame.split('%%'+token+'%%').length!==2)throw Error('Invalid challenge template '+token)
 }
 html=html.replace('%%SHELL%%',()=>Buffer.from(frame).toString('base64'))
 if(packed)html=html.replace('<script id="trail-engine">','<script>window.ALPINE_PACKED=true;window.ALPINE_EMBED=true;</script><script id="trail-engine">')

// Pure, shared by the authoring CLI and the browser. No untrusted source is accepted by the web UI.
const mark='/*zc:config*/'
const code=/^[a-z][a-z0-9-]{0,47}$/
const check=(ok,message)=>{if(!ok)throw Error(message)}
const text=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[<>\x00-\x1F]/.test(s)
function keys(object,fields){
  return object && typeof object==='object'&&!Array.isArray(object)&&
    Object.keys(object).length===fields.length&&fields.every(k=>Object.hasOwn(object,k))
}
export function validateRecipe(r) {
  check(keys(r,['schema','slug','kit','title','hook','keys','touch','settings']),'recipe fields')
  check(['zc-craft/1','zc-craft/2'].includes(r.schema)&&typeof r.slug==='string'&&code.test(r.slug),'recipe schema or slug')
  check(['grid','platform','market'].includes(r.kit),'unknown kit')
  check(text(r.title,24)&&text(r.hook,100)&&text(r.keys,80)&&text(r.touch,80),'incomplete credits or controls')
  check(Array.isArray(r.settings)&&r.settings.length>=1&&r.settings.length<=3,'one to three settings')
  let combos=1
  const used=new Set()
  for(const field of r.settings){
    check(keys(field,['key','label','default','options']),'setting fields')
    check(typeof field.key==='string'&&code.test(field.key)&&!used.has(field.key)&&!Object.hasOwn(Object.prototype,field.key)&&field.key!=='prototype','bad or duplicate field')
    used.add(field.key)
    const choices=field.options
    check(text(field.label,16)&&Array.isArray(choices)&&choices.length>=2&&choices.length<=4,'invalid label or choice count')
    for(const c of choices)check(keys(c,['value','label'])&&typeof c.value==='string'&&code.test(c.value)&&text(c.label,22),'bad option')
    check(new Set(choices.map(c=>c.value)).size===choices.length&&new Set(choices.map(c=>c.label)).size===choices.length&&choices.some(c=>c.value===field.default),'default or duplicate choice')
    combos*=choices.length
  }
  check(combos<=12,'12 combinations maximum')
  return r
}
export function normalize(r,patch={}) {
  validateRecipe(r)
  check(patch&&typeof patch==='object'&&!Array.isArray(patch)&&Object.keys(patch).every(k=>r.settings.some(f=>f.key===k)),'unknown patch keys')
  const values={}
  for(const f of r.settings) {
    const v=Object.hasOwn(patch,f.key)?patch[f.key]:f.default
    check(f.options.some(o=>o.value===v),'invalid '+f.key)
    values[f.key]=v
  }
  return values
}
export function variants(r){
  validateRecipe(r)
  return r.settings.reduce((rows,f)=>rows.flatMap(x=>f.options.map(o=>({...x,[f.key]:o.value}))),[{}])
}
export const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'"
export function configure(r,html,patch={}) {
  const parts=html.split(mark)
  check(parts.length===3&&parts[0].endsWith('ZC.config=Object.freeze(')&&parts[2].startsWith(');'),'missing or repeated config')
  const canonical=normalize(r,JSON.parse(parts[1]))
  check(JSON.stringify(canonical)===parts[1],'noncanonical config')
  const values=normalize(r,patch)
  return parts[0]+mark+JSON.stringify(values)+mark+parts[2]
}
export function stamp(r,source,common,kit) {
  const values=normalize(r)
  const slot='<!--ZC:KIT-->'
  check(source.split(slot).length===2&&!source.includes(mark)&&/^<!doctype html>/i.test(source.trim())&&/<head>/i.test(source),'use <!doctype html>, plain <head> and one <!--ZC:KIT-->')
  check(/<canvas\b/i.test(source)&&source.includes('ZC.'+r.kit+'('),'missing canvas or required kit call')
  const js=common.trim()+'\n'+kit.trim()+'\n;ZC.config=Object.freeze('+mark+JSON.stringify(values)+mark+');'
  check(!/<\/script/i.test(js),'invalid kit')
  return source.replace(/<head>/i,()=>'<head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'">')
   .replace(slot,()=>'<script>\n'+js+'\n</script>')
}

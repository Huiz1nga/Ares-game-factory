// Browser entry. These are confirmation prompts, intentionally not validated
// offers. Record keys bind a prior extraction and never select an operation.
import {bind} from '../store-zh/rules.mjs'
import {operations} from './operations.mjs'
import {links} from './locations.mjs'

export function movesFor(record){
 const id=record?.steamId
 if(!Number.isSafeInteger(id)||id<1||typeof record.en!=='string'||typeof record.title!=='string'||
   (record.aliases!=null&&(!Array.isArray(record.aliases)||record.aliases.some(v=>typeof v!=='string'))))return []
 const row=links.get(id)
 if(!row||row[0]!==bind(record))return []
 const [,digest,locale,identity,rule,a,n,b,m]=row
 const [key,relation,verb,other,choice,loss]=operations[rule]
 const [engine,pattern]=key.split('.')
 const evidence=[{code:'pair.'+rule+'.1',at:a,size:n},{code:'pair.'+rule+'.2',at:b,size:m}]
 const source='https://store.steampowered.com/app/'+id+'/?l='+locale
 return [{key,engine,pattern,rule:'pair.'+rule,extractor:'move-links',
   mode:'suggestion',requiresConfirmation:true,confidence:'partial',decision:'confirm',
   relation,cues:[verb,other],origin:locale==='english'?'商店英文介绍':'商店中文介绍',
   source,reason:verb+'，'+other+'。想试试“'+choice+'”这一步吗？',limit:loss+'。',
   store:{appid:id,locale,identity,digest,evidence}}]
}

// Keep money, raw ingredients and delivery count distinct in the editor.
export function goalUnit(config){
  if(config?.engine==='promise')return ['送达','封信']
  if(config?.engine==='roster')return ['赢下','轮']
  if(config?.engine==='workshop')return ['交单','单']
  if(config?.engine==='settle'&&config.pattern==='sweep')return ['入住','人']
  if(config?.engine==='survive')return ['收集能量','枚']
  if(config?.engine==='traverse')return ['点亮营灯','盏']
  return ['目标','分']
}

// A recipient can opt in to showing the next player a one-hop before/after note.
// Only these enumerated switches may be included. No text, reference metadata,
// interaction history, prior files or storage values are serialized.
export function receiptFor(before,after){
  if(!before||!after||before.engine!==after.engine)return null
  const allowed={
    pattern:['switch','pulse','sweep'],world:['ink','neon','dusk','alpine'],
    feel:['flow','snap','weight'],difficulty:['normal','hard','easy']
  },result={}
  for(const [field,list] of Object.entries(allowed)){
    if(before[field]!==after[field]&&list.includes(before[field])&&list.includes(after[field]))result[field]=before[field]
  }
  if((before.challenge??null)!==(after.challenge??null)&&[null,'decision'].includes(before.challenge??null)&&[null,'decision'].includes(after.challenge??null)){
    result.challenge=before.challenge==='decision'?1:0
  }
  return Object.keys(result).length?result:null
}

export function receiptLine(receipt,edited,rules){
  if(!receipt)return ''
  const names={
    world:{neon:'夜色都市',alpine:'雪岭晨光',dusk:'落日沙海',ink:'水墨江山'},
    feel:{flow:'平顺',snap:'灵敏',weight:'惯性'},
    difficulty:{easy:'轻松',normal:'标准',hard:'挑战'},
    pattern:Object.fromEntries(Object.entries(rules).map(([key,row])=>[key,row.verb]))
  }
  const lines=[]
  for(const [key,title] of [['pattern','玩法'],['world','场景'],['feel','操控'],['difficulty','难度']]){
    const v=receipt[key],w=edited[key]
    if(v!==w&&typeof v==='string'&&Object.hasOwn(names[key],v)&&Object.hasOwn(names[key],w)){
      lines.push(title+' '+names[key][v]+' → '+names[key][w])
    }
  }
  if(receipt.challenge===0&&edited.challenge==='decision')lines.push('进阶 关闭 → '+(rules[edited.pattern].goal||'开启'))
  if(receipt.challenge===1&&!edited.challenge)lines.push('进阶 开启 → 关闭')
  return lines.join(' · ')
}

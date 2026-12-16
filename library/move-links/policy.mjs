// Optional post-review deployment constraint. Purely grammatical, has no
// access to proposals, identities, sample status or labels. A separator or a
// bare grammatical object is insufficient. The original run stays immutable.
export function explicitLink(text,first,second){
 const at=first.at+first.size,to=second.at
 if(first.at<0||second.size<=0||first.size<=0||at>=to||to+second.size>text.length)return null
 const s=text.slice(at,to).trim().toLowerCase()
 if(s.length>52)return null
 const connect=[
  ['effect',/^(?:(?:will|can|directly|ultimately|also|significantly|each|may)\s+){0,3}(?:shapes?|changes?|impacts?|determines?|influences?|affects?|leads? to|alters?|defines?|decides?|results? in)$/u],
  ['depend',/^(?:that |are |which |will |be |vary )*(?:depending on|depend on|shaped by|determined by|based on|affected by|according to|influenced by)$/u],
  ['purpose',/^(?:to|in order to|so you can|and use them to|and then use them to|for the purpose of)$/u],
  ['transform',/^into$/u],
  ['effect',/^[，,]?(?:也|都|会|将|能|可能|可以|将会|直接|最终|所|则|并|进而|从而){0,5}(?:决定|影响|改变|塑造|导致|引起|导向|带来|触发|走向|决定了|影响到|推动|解锁)$/u],
  ['depend',/^(?:将|会|都|也|则|最终|完全|主要){0,5}(?:取决于|依据|根据|由|随着)$/u],
  ['purpose',/^[，,]?(?:以|从而|并|再|然后|并将其|用它们|用这些材料|用这些资源|可|可以)?(?:用于|来|用来|用以|以便|就能|才能|以)$/u],
  ['transform',/^[，,]?(?:并|再|然后)?(?:将其|把它们)(?:加工为|加工成|制成|转变成|变成|转化为)?$/u]
 ]
 const code=connect.find(([,re])=>re.test(s))?.[0]
 if(!code)return null
 const pos=text.indexOf(text.slice(at,to).trim(),at)
 return {code,at:pos,size:text.slice(at,to).trim().length}
}

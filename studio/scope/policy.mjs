// 流水线入口依赖 Node。这里仅保留浏览器所需的纯文本检查，测试对照原规则，避免口径漂移。
import {parse} from '../../fusion/parse.mjs'

const reference=/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/
const contact=/\S+@\S+\.\S+|(?:\+?86[- ]?)?1[3-9](?:[ -]?\d){9}|\d{17}[\dxX]|(?:微信号|手机号|身份证号|电话号码|真实姓名|邮箱)\s*[:：=]|https?:\/\/|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/i
const multiplayer=/联机|联网|多人|双人|两人一起玩|在线|组队|同屏|协作|合作|实时同步|匹配对手|好友(?:对战|对局|竞速)|跨平台对战|天梯匹配|排位赛|联赛|排行榜|pvp|multiplayer|co-op/i

const absentObject=/^(?:开船|小船|游船|划船|驾驶小船|开快艇|渡船|开船过关|控(?:制)?(?:车|船)速(?:度)?|跑山路|转弯|过弯|弯道|拐弯|赛道|菜园|菜地|收菜|摘菜|摘花|卖菜|点餐|收庄稼|顾客点单|顾客下单|客人点单|果树|宝石|水晶)$/
const fillers=/能不能|可以吗|我希望|我想要|想要|我想|帮我|请给我|给我|做一个|做个|来一个|来个|来点|一个|小游戏|游戏|手机上|能玩|试玩|原创|这次|一下|一点|最好|希望|务必|必须|一定要|锁定|保留|不能有|不需要|不想要|不要|别用|去掉|排除|禁止|不想|只能|只要|喜欢|首选|需要|可以|走错|失误后|还能|同时|然后|接着|并且|以及|或者|就好|就行|谢谢|都行|随便|目标数|目标|数量|配色|画面|节奏|颜色|采用|使用|改成|调成|设为|换成|选择|控制|调整|穿过|通过|完成|收集|收齐|集齐|拾取|拿到|避开裂石|按单|按要求|按订单|水果|果子|左右|方向|速度|[做给请我想要得能来在用让把玩看走过选按再先就和也与或并的地了吧啊是为将可加、：:,\s]/gu
function residuals(text,engine) {
  const reasons=[]
  for(const part of text.normalize('NFKC').split(/[\n\r,;。!?！？，；]+/)) {
    const clause=part.trim()
    if(!clause) continue
    const {requests}=parse(clause)
    if((engine==='grid' && /水果|果子|速度|驾驶/.test(clause)) ||
       (engine==='route' && /水果|果子|采集|收集|拾取/.test(clause)) ||
       (engine==='garden' && /选道|速度|裂石|方向/.test(clause))) {
      reasons.push('「'+clause.slice(0,60)+'」含有该玩法没有的对象或操作。')
    }
    if(/(?:指定|给我|必须|允许|可以|最多|只有|再来|额外|奖励|限制)(?:再|多)?[一二两三四五六七八九十0-9]+次(?:失误|机会|重试|复活)/.test(clause)) {
      reasons.push('当前不能指定精确的重试次数。')
    }
    let offset=0,rest=''
    for(const r of requests) {
      if(!Number.isInteger(r.index) || r.index<offset || r.implied) continue
      rest+=clause.slice(offset,r.index)+'|'
      offset=r.index+r.term.length
      if(r.priority!=='exclude' && absentObject.test(r.term)) {
        reasons.push('当前玩法不能承诺「'+r.term+'」对应的具体对象或动作。')
      }
    }
    rest+=clause.slice(offset)
    const omitted=rest.split('|').map(s=>s.replace(fillers,'')).filter(Boolean)
    if(omitted.length) reasons.push('请单独确认「'+clause.slice(0,60)+'」中的未覆盖要求。')
  }
  return [...new Set(reasons)]
}

export {contact,reference,multiplayer,residuals}

// Recorded beats are selected by the editors. Keep their time separate from the scrolling video.
// The tick is a second guard against a re-cut using an outdated start frame.
import {moments as episode14} from './season14/moments.mjs'
import {moments as episode17} from './season17/moments.mjs'
import {moments as episode19} from './season19/moments.mjs'
import {moments as episode20} from './season20/moments.mjs'
import {moments as episode21} from './season21/moments.mjs'
import {moments as episode18} from './season18/moments.mjs'
import {moments as episode16} from './season16/moments.mjs'
import {moments as episode15} from './season15/moments.mjs'
export const moments=new Map([
  ['clip-65',{frame:106,tick:250,tease:'只剩一颗心了。你敢从追兵中间穿过去吗？',lead:'直接按方向键开始，别忘了闪避。'}],
  ['clip-66',{frame:64,tick:266,tease:'眼看就要蓄过头了。现在松手，还是再等等？',begin:'按住蓄力',lead:'按住蓄力，等指针折返再松手。'}],
  ['clip-67',{frame:77,tick:344,tease:'只剩 3 步，离最后两枚印记还差一步。',lead:'先想好怎么走。按下第一步才开始。'}],
  ['clip-68',{frame:68,tick:144,tease:'脚下已经悬空了，这一跳还来得及吗？',begin:'起跳接手',lead:'起跳接手，落稳再向右。'}],
  ['clip-69',{frame:181,tick:660,tease:'最后一条命，长音的尾巴还没到。',lead:'先点接手，看音符进圈再按住。'}],
  ['clip-70',{frame:145,tick:1040,tease:'只剩一颗心。这回要不要转身？',lead:'直接按方向键转身，等金圈亮起。'}],
  ['clip-71',{frame:53,tick:360,tease:'信到了，小砚却飞走了。还有一次改口的机会。',lead:'左右选一句回信，按确认。'}],
  ['clip-72',{frame:64,tick:604,tease:'纸多了一张，果子少了一颗。哪艘艇该换岗？',lead:'左右选岛，向下改派。'}],
  ['clip-73',{frame:76,tick:516,tease:'空地留给花树，会比多盖一栋住得下更多人吗？',lead:'上下选建筑，确认落地。'}],
  ['clip-74',{frame:88,tick:248,tease:'就剩一杯果汁。等果子熟，还是先接小单？',lead:'上下换单，按确认交货。'}],
  ['clip-75',{frame:88,tick:224,tease:'只剩最后一颗心。你会守在哪一格？',lead:'方向键选青点，确认拦截。'}],
  ['clip-76',{frame:100,tick:248,tease:'只差一点光，偏偏刚出的那张还在休息。',lead:'左右换牌，确认出牌。'}],
  ['clip-77',{frame:53,tick:118,tease:'只够榨一杯。你愿意为九枚金币再等一茬吗？',lead:'点接手让时间继续。等苹果长好再采。'}],
  ['clip-78',{frame:140,tick:304,tease:'跑得太快，连灯都点不着。要在哪儿松手？',lead:'向上走进金圈，松手停稳。'}],
  ['clip-79',{frame:114,tick:286,tease:'只差一步就被追上了。拿加速，还是绕去捡盾？',lead:'往左下拿盾，或者往左上拿加速。'}],
  ['clip-80',{frame:121,tick:556,tease:'两座工坊，产量还是零。该补哪一格？',lead:'按 ↓ 切换到风塔，再确认建造。'}],
  ['clip-81',{frame:66,tick:200,tease:'桥已经搭好了，第一份礼物从哪里发？',lead:'先在邮局确认发货，再选新的出发点。'}],
  ['clip-82',{frame:109,tick:242,tease:'四连已经到手。再贪一颗，下一单会变成什么？',lead:'向左连上第五颗葡萄，再确认。'}],
  ['clip-83',{frame:88,tick:202,tease:'小猫摆在了斜角，只剩一颗心。往哪挪一格？',lead:'往左一格，确认把猫放在垫子上方。'}],
  ['clip-84',{frame:52,tick:122,tease:'方向已经瞄准了。多蓄半秒，会滚过洞口吗？',begin:'按住蓄力',lead:'按住蓄力，第一次到绿区就松手。'}],
  ['clip-85',{frame:134,tick:286,tease:'刚亮了一颗星。再移这一列，还是换到隔壁？',lead:'先按右选隔壁那列，再按移列。'}],
  ['clip-86',{frame:71,tick:236,tease:'星星早就够了。最后这一跳，跳不跳？',lead:'按住右，别跳。贴地捡最后一个果子。'}],
  ['clip-87',{frame:16,tick:32,tease:'青豆吃果能多回体，泡芙跳得高。要摘两颗星，带谁？',lead:'右选泡芙再确认。按住右，在第一、三处起跳。'}],
  ['clip-88',{frame:82,tick:260,tease:'只剩四步。团团离终点就一格，先送谁？',lead:'按上换阿栗，右走三格。按下换团团，右走一格。'}],
  ['clip-89',{frame:94,tick:526,tease:'满筐苹果，果汁还是零。花六币升精酿吗？',lead:'按确认升精酿，左移两格榨汁，再右移一格交单。'}],
  ['clip-90',{frame:106,tick:360,tease:'营灯落在身后了。回头还要冲刺吗？',lead:'按住下走回金圈，松手站稳，别冲刺。'}],
  ['clip-91',{frame:60,tick:144,tease:'这一闪，够不够摸到第二个双箭头？',lead:'按住上再点闪避，到顶边往左拿双箭头。'}],
  ...episode14,
  ...episode15,
  ...episode16,
  ...episode17,
  ...episode18,
  ...episode19,
  ...episode20,
  ...episode21
])
export const momentTime=m=>(m.frame+.5)/30

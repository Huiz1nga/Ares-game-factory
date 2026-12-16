// 专用合成示例。只将完整记录送到命令行标准输入，校验输出不含原稿。
import {chooseGame} from '../../choice.mjs'
import {createVersion,editVersion} from '../../deck/delivery.mjs'

const original={text:'想做一条水墨邮路，边走边改一副牌，投递五封信。高风阻，失误即结束。',picks:[]}
const {input,choice}=chooseGame(original)
const version=editVersion(createVersion(input),{pace:'calm'})
console.log(JSON.stringify({format:'zaochang/deck-brief/1',original,choice,version}))

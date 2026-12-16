import {test} from 'node:test'
import assert from 'node:assert/strict'
import {extractText} from '../extract.mjs'

// Synthetic examples, unrelated to catalog titles, templates or app IDs.
const yes=[
  ['switch','strong','你必须核对证词与地图，排除不符的嫌疑人。'],
  ['switch','strong','Compare a photograph with a witness statement to rule out a suspect.'],
  ['switch','strong','Cross-check the map against the roster and eliminate suspects.'],
  ['switch','strong','比对一份证词与另一份证词，排除无辜的人。'],
  ['switch','partial','仔细交叉比对两份日志，判断哪一份记录符合真实情况。'],
  ['switch','partial','Players must cross-reference the documents to identify the correct person.'],
  ['switch','partial','Find contradictions between the statements.'],
  ['switch','partial','你找出各份证词之间的矛盾，确认正确的选项。'],
  ['switch','strong','玩家需要找出两份口供之间的矛盾，确定谁在撒谎。'],
  ['switch','partial','你要比对照片和登记名册，锁定收件人的身份。'],
  ['switch','partial','By cross-checking two signed records, you must determine whether a statement is true.'],
  ['sweep','strong','玩家需要比对发车时间与到站时间，按时间差排除不可能的车次。'],
  ['sweep','strong','Compare departure and arrival times to rule out the impossible train.'],
  ['sweep','strong','You must compare the time of departure against the time of arrival and rule out an impossible route.'],
  ['pulse','strong','从寄件处逐站追踪下一站，沿多次中转推断最终目的地。'],
  ['pulse','strong','你要沿交接链倒推上一位经手人，查明最初的寄件人。'],
  ['pulse','strong','Trace the next stop at each station to deduce the final destination.'],
  ['pulse','strong','You must trace the previous owner at each step to identify the original sender.'],
  ['pulse','strong','Retrace each handoff to the previous recipient to deduce the origin.']
]
for(const [pattern,confidence,s] of yes)test(pattern+' / '+s,()=>{
  const text='🌙  \r\n  '+s
  const [m,...others]=extractText(text)
  assert.equal(m?.pattern,pattern)
  assert.equal(m.confidence,confidence)
  assert.deepEqual(others,[])
  assert.equal(m.at,text.indexOf(s))
  assert.equal(text.slice(m.at,m.at+m.size),s.slice(0,-1))
  for(const p of [m.action,m.result,...m.inputs])assert.ok(p.at>=m.at&&p.size&&p.at+p.size<=m.at+m.size)
})
const no={
  vague:[
    '你是一名侦探，收集所有线索还原真相。',
    '你是推理高手，需要搜集多份证词、地图、照片，找到凶手。',
    '收集线索并推断出谁是凶手，解开谜团。',
    '搜寻证据与照片，分析神秘失踪案件，找出真相。',
    'The detective needs your help to solve mysteries with logic.',
    'Inspect two sets of documents and identify the liar.',
    'Compare different clues to solve the mystery.',
    '你要交叉比对证词与照片，破解谜团。',
    '推理小游戏里的一张旧车票会揭晓身份。',
    '你可以交叉比对地图和照片。再找出谁在撒谎。',
    'Cross-check the photos and the logs.\nRule out the suspect.',
    'Compare the documents to decide which character you like best.'
  ],
  solo:[
    '你要比对同一张照片上的细节，确定嫌疑人的身份。',
    '你要核对一份记录，判断谁在说谎。',
    '检查一份证词，指出其中的矛盾，锁定嫌疑人。',
    '你要比对一份证词中的照片，判断是否真实。',
    'Compare a single document to identify the culprit.',
    'Find contradictions within testimonies to expose the liar.',
    'Check the same clue twice to deduce the suspect.',
    'Cross-check a clue, identify the killer.',
    'Find contradictions in a witness statement and identify the liar.',
    'Cross-reference the photograph with itself to identify a suspect.',
    '你比对口供或照片，找出嫌疑人。',
    '你比对照片与照片，找出嫌疑人。'
  ],
  actor:[
    '不需要你比对证词与地图，排除嫌疑人。',
    '你可以看着助手比对证词与地图，锁定嫌疑人。',
    '你会收到自动比对两份日志后得出的嫌疑人身份。',
    '玩家可以看别人比对口供和照片，找出嫌疑人。',
    '角色扮演故事里有一名侦探比对口供与照片，找出嫌疑人。',
    '玩家让同伴对照证词和地图，确认嫌疑人。',
    '在游戏中，警方交叉比对两份名单，找出嫌疑人。',
    '你将见证市民对照证词与照片找到嫌疑人。',
    'You can have the guards compare statements and photos to identify a suspect.',
    'You see a detective compare two reports to identify the culprit.',
    'You have to ask your advisor to compare records and lists to identify the suspect.',
    'You cannot compare a statement and a photo to identify suspects.',
    'You watch the detective compare statements with photos to rule out suspects.',
    'The narrator says that she will compare the map with a record to determine the location.',
    'You can ask him to cross-check two reports to identify the killer.',
    'You must never compare a photograph with a document to rule out suspects.',
    'Do not cross-check the statements to identify the liar.'
  ],
  disconnected:[
    '在装饰品商店对照两张照片，选择你喜欢的外观。',
    '你先收集两份证词，核对一张照片，找出嫌疑人。',
    '你要核对照片，再收集证词，找出嫌疑人。',
    '核对两份报告，另外找出谁在撒谎。',
    '在支线中比对两份证词排除嫌疑人。',
    '在前作中你需要交叉比对口供与地图，确认嫌疑人。',
    '未来版本中玩家可以对照照片与证言，锁定嫌疑人。',
    'In a previous game you compare two reports to identify the culprit.',
    'Compare the map and the records to identify the suspect in this optional DLC.',
    '你和其他玩家一起核对证词和地图，找出嫌疑人。',
    '玩家在多条线索中比对一张照片，确定嫌疑人身份。',
    '你比对照片和一张照片中的名单，锁定证人身份。',
    '比对两条线索看谁得分更高，并找出嫌疑人。',
    '比对两条记录，查明是否全员完成成就。',
    'Compare two statements to find which story you like most.',
    'Compare documents to find where to travel.',
    '你核对照片与地图，随机选择一个嫌疑人。',
    'Compare the photo and collect a map to find the location.',
    'Collect two records, then compare a photograph to identify the culprit.',
    'Compare the prices of the documents and maps to identify a suspect.',
    'In an optional mini-game, cross-check documents to identify the culprit.',
    'Match the two decorative photographs and choose the correct person.',
    'Cross-reference the statements and randomly choose a suspect.',
    'Compare two reports to earn points, then collect a photo to identify the killer.'
  ],
  time:[
    '你根据案发时间推断谁是凶手。',
    '按顺序拼凑出事件时间线，确定谁在说谎。',
    '你要核对到站时间和到达时刻，按时差排除一辆列车。',
    '比较出发时间与到站时间，算出总车程。',
    'Compare the departure time and arrival time to check the timetable.',
    'Compare the arrival time and arrival timestamp to rule out the impossible train.',
    'Compare the train departure time and arrival time after dinner, then identify the train.',
    'Use a single time stamp to eliminate a suspect.',
    'Compare a train ticket and a map of departure times to buy a pass.'
  ],
  chain:[
    '沿脚印逐步追踪，找到隐藏的宝物。',
    '你要追溯每次转手的记录，调查一段失去的历史。',
    '追溯下一站，推断最终目的地。',
    '逐站追踪下一站，打卡签到，确定最终目的地。',
    '你按照导航逐站追踪下一站，找出最终目的地。',
    'Follow each clue to identify the original sender.',
    'Trace the next transfer to determine the destination.',
    'Follow the next stop at each station to identify your destination.',
    'Follow the next stop at each station for sightseeing and find the final destination.',
    'Reconstruct the sequence of events and identify a suspect.'
  ]
}
for(const [group,lines] of Object.entries(no))test(group+' · '+lines.length+' exclusions',()=>{
  assert.deepEqual(lines.filter(line=>extractText(line).length),[])
})
test('No title, metadata or translated fragments as inputs',()=>{
  assert.deepEqual(extractText({title:yes[0][2],steamId:1}),[])
  assert.deepEqual(extractText('核对两份证词。\nIdentify the liar.'),[])
})

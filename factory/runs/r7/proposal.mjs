import harbor from '../r5/proposal.mjs'

export default {
  theme: 'garden',
  limit: 5,
  rule: '每次连续缓行、快行、快行，第三步额外获得 2 分。',
  bonus(s, key) {
    return harbor.bonus(s, key) ? 2 : 0
  }
}

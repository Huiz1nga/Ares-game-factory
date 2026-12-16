export default {
  rule: '每次连续缓行、快行、快行，第三步额外获得 3 分。',
  bonus(s, key) {
    return key === 'B' && s.history.endsWith('AB') ? 3 : 0
  }
}
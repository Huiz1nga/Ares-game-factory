export default {
  rule: '首次连续三次缓行额外获得 4 分，每局仅一次。',
  bonus(s, key) {
    return key === 'A' && s.history.endsWith('AA') && !s.history.includes('AAA') ? 4 : 0
  }
}
// 同一标签页只存密文。口令、解密密钥始终只在当前页面的内存中。
// 用作意外刷新恢复与主持人交接，不具备同机恶意脚本或开发者工具隔离能力。
const slot = 'zc.audit.v1'
const bytes = n => crypto.getRandomValues(new Uint8Array(n))
const as64 = data => {
  let value = ''
  for (let i = 0; i < data.length; i += 8192) value += String.fromCharCode(...data.subarray(i, i + 8192))
  return btoa(value)
}
const un64 = value => Uint8Array.from(atob(value), c => c.charCodeAt(0))
const encoder = new TextEncoder()

async function derive(password, salt) {
  const seed = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt }, seed,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
async function encrypt(key, text) {
  const iv = bytes(12)
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(text))
  return { iv: as64(iv), data: as64(new Uint8Array(data)) }
}
async function decrypt(key, item) {
  const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(item.iv) }, key, un64(item.data))
  return new TextDecoder().decode(data)
}
export function canRecover() {
  try { return !!sessionStorage.getItem(slot) } catch { return false }
}
export function erase() { sessionStorage.removeItem(slot) }

export async function openVault(password, resume = false) {
  const item = resume && JSON.parse(sessionStorage.getItem(slot))
  const salt = item ? un64(item.salt) : bytes(16)
  const key = await derive(password, salt)
  const previous = item && JSON.parse(await decrypt(key, item))
  const challenge = await encrypt(key, '造场独立主持')
  let seq = 0
  return {
    previous,
    async matches(guess) {
      try { return await decrypt(await derive(guess, salt), challenge) === '造场独立主持' }
      catch { return false }
    },
    async save(batch) {
      const ticket = ++seq
      const box = await encrypt(key, JSON.stringify(batch))
      if (ticket === seq) sessionStorage.setItem(slot, JSON.stringify({ salt: as64(salt), ...box }))
    },
    clear() { ++seq; erase() }
  }
}

export function encodeState(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj))
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeState(str) {
  try {
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0))
    const obj = JSON.parse(new TextDecoder().decode(bytes))
    return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : null
  } catch {
    return null
  }
}

const KEY = 'tinh-thue:saved'

export function loadSaved() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

export function saveResult(entry) {
  const list = [{ ...entry, id: Date.now().toString(36), at: new Date().toISOString() }, ...loadSaved()].slice(0, 100)
  localStorage.setItem(KEY, JSON.stringify(list))
  return list
}

export function removeSaved(id) {
  const list = loadSaved().filter((x) => x.id !== id)
  localStorage.setItem(KEY, JSON.stringify(list))
  return list
}

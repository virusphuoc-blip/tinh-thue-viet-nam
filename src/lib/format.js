export const vnd = (n) => `${Math.round(n || 0).toLocaleString('vi-VN')} đ`
export const num = (n) => Math.round(n || 0).toLocaleString('vi-VN')
export const pct = (r) => `${(r * 100).toLocaleString('vi-VN', { maximumFractionDigits: 3 })}%`
export const parseNum = (s) => {
  const v = Number(String(s ?? '').replace(/[^\d]/g, ''))
  return Number.isFinite(v) ? v : 0
}

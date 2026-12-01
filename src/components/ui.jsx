import { useState } from 'react'
import config from '../config/taxConfig.json'
import { num, parseNum, vnd } from '../lib/format.js'
import { encodeState, saveResult } from '../lib/share.js'

export const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200'

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}

export function MoneyInput({ value, onChange, suffix = 'đ', ...rest }) {
  return (
    <div className="relative">
      <input inputMode="numeric" className={`${inputCls} pr-10`} value={value === '' || value == null ? '' : num(value)} onChange={(e) => onChange(e.target.value.trim() === '' ? '' : parseNum(e.target.value))} {...rest} />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400">{suffix}</span>
    </div>
  )
}

export function Select({ value, onChange, options, ...rest }) {
  return (
    <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-start gap-2 text-sm text-slate-700">
      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-emerald-700" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  )
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex w-full rounded-lg border border-slate-300 bg-white p-1">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${value === o.value ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{o.label}</button>
      ))}
    </div>
  )
}

export function Examples({ examples, onPick }) {
  return (
    <div className="no-print rounded-xl border border-amber-200 bg-amber-50 p-3">
      <p className="mb-2 text-sm font-semibold text-amber-900">Ví dụ mẫu — bấm để xem ngay kết quả</p>
      <div className="flex flex-wrap gap-2">
        {examples.map((ex) => (
          <button key={ex.title} type="button" onClick={() => onPick(ex.input)} className="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-sm text-amber-900 hover:bg-amber-100">{ex.title}</button>
        ))}
      </div>
    </div>
  )
}

export function Sources({ keys, effective }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
      <h2 className="mb-1 font-semibold text-slate-900">Căn cứ pháp lý</h2>
      {effective && <p className="mb-2 text-slate-600">{effective}.</p>}
      <ul className="list-disc space-y-1 pl-5">
        {keys.map((k) => (
          <li key={k}><a className="text-emerald-800 underline" href={config.sources[k].url} target="_blank" rel="noopener noreferrer">{config.sources[k].label}</a></li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-500">Số liệu cập nhật ngày {config.meta.updatedAt.split('-').reverse().join('/')}.</p>
    </section>
  )
}

export function Disclaimer() {
  return (
    <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">
      <strong>Lưu ý:</strong> Kết quả chỉ mang tính tham khảo. Số thuế chính thức do cơ quan thuế xác định. Bạn nên đối chiếu với cơ quan thuế (Cục Thuế – Bộ Tài chính, <a className="underline" href="https://www.gdt.gov.vn" target="_blank" rel="noopener noreferrer">gdt.gov.vn</a>) trước khi kê khai, nộp thuế.
    </p>
  )
}

export function Result({ result, title, path, input }) {
  const [msg, setMsg] = useState('')
  const main = result.summary.find((s) => s.main)
  const link = () => `${window.location.origin}${path}?d=${encodeState(input)}`
  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(''), 2500) }
  const share = async () => {
    const url = link()
    window.history.replaceState(null, '', url)
    try {
      await navigator.clipboard.writeText(url)
      flash('Đã sao chép link kết quả')
    } catch {
      window.prompt('Sao chép link kết quả:', url)
    }
  }
  const save = () => {
    saveResult({ title, path, input, total: main?.value ?? 0, totalLabel: main?.label ?? '' })
    flash('Đã lưu vào mục "Đã lưu" trên máy này')
  }
  return (
    <section className="space-y-4" aria-live="polite">
      <div className="rounded-xl border border-emerald-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Kết quả</h2>
        <dl className="grid gap-2 sm:grid-cols-2">
          {result.summary.map((s) => (
            <div key={s.label} className={`rounded-lg p-3 ${s.main ? `${s.warn ? 'bg-rose-700' : 'bg-emerald-700'} text-white sm:col-span-2` : s.good ? 'bg-emerald-50' : 'bg-slate-50'}`}>
              <dt className={`text-sm ${s.main ? 'text-white/85' : 'text-slate-600'}`}>{s.label}</dt>
              <dd className={`font-semibold ${s.main ? 'text-2xl' : 'text-lg'}`} data-testid={s.main ? 'main-result' : undefined}>{s.text ?? vnd(s.value)}</dd>
            </div>
          ))}
        </dl>
        <div className="no-print mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={save} className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700">Lưu kết quả</button>
          <button type="button" onClick={() => window.print()} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-100">In / Xuất PDF</button>
          <button type="button" onClick={share} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-100">Chia sẻ link</button>
          {msg && <span className="self-center text-sm text-emerald-800" role="status">{msg}</span>}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Cách tính chi tiết từng bước</h2>
        <ol className="space-y-2">
          {result.steps.map((s, i) => (
            <li key={i} className={`rounded-lg border p-3 ${s.strong ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200'}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-medium text-slate-900">{i + 1}. {s.label}</span>
                {s.value != null && <span className="font-semibold tabular-nums">{s.value < 0 ? `− ${vnd(-s.value)}` : vnd(s.value)}</span>}
              </div>
              <p className="mt-1 break-words text-sm text-slate-600">{s.formula}</p>
            </li>
          ))}
        </ol>
        {result.table && (
          <div className="mt-4">
            <h3 className="mb-2 font-medium text-slate-900">{result.table.title}</h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-sm">
                <thead><tr className="bg-slate-100 text-left">{result.table.head.map((h) => <th key={h} className="border border-slate-200 px-2 py-1.5">{h}</th>)}</tr></thead>
                <tbody>{result.table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="border border-slate-200 px-2 py-1.5 tabular-nums">{c}</td>)}</tr>)}</tbody>
                <tfoot><tr className="bg-emerald-50 font-semibold">{result.table.foot.map((c, j) => <td key={j} className="border border-slate-200 px-2 py-1.5 tabular-nums">{c}</td>)}</tr></tfoot>
              </table>
            </div>
          </div>
        )}
        {result.notes?.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">{result.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      </div>
    </section>
  )
}

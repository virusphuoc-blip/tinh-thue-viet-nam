import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '../lib/hooks.js'
import { vnd } from '../lib/format.js'
import { encodeState, loadSaved, removeSaved } from '../lib/share.js'

export default function Saved() {
  usePageMeta('Kết quả đã lưu', 'Các kết quả tính thuế bạn đã lưu trên thiết bị này.')
  const [list, setList] = useState(loadSaved)
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Kết quả đã lưu</h1>
        <p className="mt-1 text-slate-600">Kết quả được lưu ngay trên trình duyệt của thiết bị này, không gửi lên máy chủ.</p>
      </header>
      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-600">Chưa có kết quả nào. Hãy tính thuế rồi bấm “Lưu kết quả”.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <div>
                <p className="font-medium text-slate-900">{x.title}</p>
                <p className="text-sm text-slate-600">{x.totalLabel}: <strong>{vnd(x.total)}</strong> · {new Date(x.at).toLocaleString('vi-VN')}</p>
              </div>
              <div className="flex gap-2">
                <Link to={`${x.path}?d=${encodeState(x.input)}`} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white">Mở lại</Link>
                <button type="button" onClick={() => setList(removeSaved(x.id))} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm">Xóa</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

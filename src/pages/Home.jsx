import { Link } from 'react-router-dom'
import config from '../config/taxConfig.json'
import { usePageMeta } from '../lib/hooks.js'
import { Disclaimer } from '../components/ui.jsx'
import { NAV } from '../nav.js'

export default function Home() {
  usePageMeta('Tính thuế online miễn phí', 'Công cụ miễn phí tính thuế TNCN, thuế hộ kinh doanh, thuế đất, lệ phí trước bạ, thuế TNDN theo quy định mới nhất năm 2026. Có cách tính chi tiết từng bước, không cần đăng nhập.')
  return (
    <div className="space-y-5">
      <header className="rounded-2xl bg-emerald-800 p-5 text-white sm:p-8">
        <h1 className="text-2xl font-bold sm:text-3xl">Tính thuế Việt Nam {config.meta.taxYear}</h1>
        <p className="mt-2 max-w-2xl text-emerald-50">Miễn phí, không cần đăng nhập. Tính theo quy định mới nhất và giải thích cách tính từng bước để ai cũng hiểu.</p>
        <p className="mt-3 text-sm text-emerald-200">Số liệu cập nhật ngày {config.meta.updatedAt.split('-').reverse().join('/')}.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {NAV.filter((n) => n.desc).map((n) => (
          <Link key={n.to} to={n.to} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-500 hover:shadow">
            <div className="text-2xl" aria-hidden="true">{n.icon}</div>
            <h2 className="mt-1 font-semibold text-slate-900">{n.full}</h2>
            <p className="mt-1 text-sm text-slate-600">{n.desc}</p>
          </Link>
        ))}
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
        <h2 className="mb-2 text-lg font-semibold text-slate-900">Điểm mới năm 2026 đã được áp dụng</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Thuế TNCN tiền lương: biểu lũy tiến còn 5 bậc (5% – 35%), giảm trừ bản thân 15,5 triệu đồng/tháng, người phụ thuộc 6,2 triệu đồng/tháng.</li>
          <li>Hộ kinh doanh: bỏ thuế khoán; doanh thu từ 1 tỷ đồng/năm trở xuống không phải nộp thuế GTGT, TNCN.</li>
          <li>Giảm 30% thuế TNCN từ kinh doanh và thuế TNDN năm 2026–2027 cho doanh thu không quá 10 tỷ đồng/năm.</li>
          <li>Thuế TNDN: 15% (doanh thu đến 3 tỷ), 17% (đến 50 tỷ), 20% (phổ thông); miễn thuế khi doanh thu không quá 1 tỷ đồng.</li>
          <li>Tiền chậm nộp thuế 0,03%/ngày; lương cơ sở 2.530.000 đồng từ 01/7/2026.</li>
        </ul>
      </section>
      <Disclaimer />
    </div>
  )
}

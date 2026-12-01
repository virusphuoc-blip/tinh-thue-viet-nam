import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom'
import { NAV } from './nav.js'
import { APP_NAME, APP_VERSION, COPYRIGHT } from './version.js'
import Home from './pages/Home.jsx'
import Pit from './pages/Pit.jsx'
import PitRefund from './pages/PitRefund.jsx'
import Household from './pages/Household.jsx'
import Land from './pages/Land.jsx'
import Fee from './pages/Fee.jsx'
import Cit from './pages/Cit.jsx'
import Lookup from './pages/Lookup.jsx'
import Saved from './pages/Saved.jsx'

function Layout({ children }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <header className="no-print sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-6xl px-3">
          <div className="flex items-center justify-between py-2">
            <Link to="/" className="text-lg font-bold text-emerald-800">{APP_NAME}</Link>
            <span className="text-xs text-slate-500">Miễn phí · Không cần đăng nhập</span>
          </div>
          <nav className="-mx-3 flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Các loại thuế">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{n.short}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-3 py-4">{children}</main>
      <footer className="border-t border-slate-200 bg-white px-3 py-4 text-center text-sm text-slate-600">
        <p>{COPYRIGHT} Liên hệ: <a href="mailto:lienhe@vhphuoc.io.vn">lienhe@vhphuoc.io.vn</a></p>
        <p className="mt-1 text-xs text-slate-500">{APP_NAME} · Phiên bản {APP_VERSION} · Kết quả chỉ mang tính tham khảo.</p>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/thue-tncn" element={<Pit />} />
          <Route path="/hoan-thue-tncn" element={<PitRefund />} />
          <Route path="/thue-ho-kinh-doanh" element={<Household />} />
          <Route path="/thue-dat" element={<Land />} />
          <Route path="/le-phi-truoc-ba" element={<Fee />} />
          <Route path="/thue-tndn" element={<Cit />} />
          <Route path="/tra-cuu" element={<Lookup />} />
          <Route path="/da-luu" element={<Saved />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

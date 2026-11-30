import { useState } from 'react'
import config from '../config/taxConfig.json'
import { usePageMeta } from '../lib/hooks.js'
import { Disclaimer, Field, MoneyInput } from '../components/ui.jsx'
import { calcLateInterest } from '../lib/calc.js'
import { num, pct, vnd } from '../lib/format.js'

const th = 'border border-slate-200 bg-slate-100 px-2 py-1.5 text-left'
const td = 'border border-slate-200 px-2 py-1.5 align-top'

function Card({ title, children, sourceKeys }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="mb-2 text-lg font-semibold text-slate-900">{title}</h2>
      <div className="overflow-x-auto text-sm">{children}</div>
      {sourceKeys && (
        <p className="mt-2 text-xs text-slate-500">Nguồn: {sourceKeys.map((k, i) => <span key={k}>{i > 0 && '; '}<a className="text-emerald-800 underline" href={config.sources[k].url} target="_blank" rel="noopener noreferrer">{config.sources[k].label}</a></span>)}</p>
      )}
    </section>
  )
}

export default function Lookup() {
  usePageMeta('Tra cứu biểu thuế, giảm trừ, hạn nộp, mức phạt chậm nộp', 'Tra cứu biểu thuế TNCN 2026, mức giảm trừ gia cảnh, tỷ lệ thuế hộ kinh doanh, lệ phí trước bạ, hạn nộp thuế, tiền chậm nộp và mức phạt, kèm link nguồn chính thức.')
  const { pit, household: hh, landTax, registrationFee: fee, cit, lookup, lateInterest } = config
  const [amount, setAmount] = useState(10000000)
  const [days, setDays] = useState(30)
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Tra cứu thuế {config.meta.taxYear}</h1>
        <p className="mt-1 text-slate-600">Bảng biểu thuế, mức giảm trừ, hạn nộp và mức phạt đang áp dụng. Cập nhật ngày {config.meta.updatedAt.split('-').reverse().join('/')}.</p>
      </header>

      <Card title="Biểu thuế lũy tiến từng phần — thuế TNCN từ tiền lương, tiền công" sourceKeys={['luatTncn']}>
        <table className="w-full min-w-[480px] border-collapse">
          <thead><tr><th className={th}>Bậc</th><th className={th}>Thu nhập tính thuế/tháng</th><th className={th}>Thu nhập tính thuế/năm</th><th className={th}>Thuế suất</th></tr></thead>
          <tbody>
            {pit.brackets.map((b, i) => {
              const prev = i ? pit.brackets[i - 1].upToMonthly : 0
              const range = (m) => (b.upToMonthly == null ? `Trên ${num(prev * m)}` : `${prev ? `Trên ${num(prev * m)} đến` : 'Đến'} ${num(b.upToMonthly * m)}`)
              return <tr key={b.level}><td className={td}>{b.level}</td><td className={td}>{range(1)}</td><td className={td}>{range(12)}</td><td className={td}>{pct(b.rate)}</td></tr>
            })}
          </tbody>
        </table>
      </Card>

      <Card title="Giảm trừ gia cảnh và bảo hiểm bắt buộc" sourceKeys={['nq110', 'luongCoSo']}>
        <table className="w-full min-w-[480px] border-collapse">
          <tbody>
            <tr><td className={td}>Giảm trừ cho bản thân người nộp thuế</td><td className={td}>{vnd(pit.deductions.selfMonthly)}/tháng ({vnd(pit.deductions.selfMonthly * 12)}/năm)</td></tr>
            <tr><td className={td}>Giảm trừ cho mỗi người phụ thuộc</td><td className={td}>{vnd(pit.deductions.dependentMonthly)}/tháng</td></tr>
            <tr><td className={td}>Người lao động đóng bảo hiểm</td><td className={td}>BHXH {pct(pit.insurance.employeeRates.bhxh)} + BHYT {pct(pit.insurance.employeeRates.bhyt)} + BHTN {pct(pit.insurance.employeeRates.bhtn)}</td></tr>
            {pit.insurance.baseSalaryPeriods.map((p) => <tr key={p.id}><td className={td}>Lương cơ sở {p.label} ({p.source})</td><td className={td}>{vnd(p.baseSalary)} → trần đóng BHXH, BHYT {vnd(p.baseSalary * pit.insurance.capMultiple)}/tháng</td></tr>)}
            {pit.insurance.regionalMinWages.map((r) => <tr key={r.id}><td className={td}>Lương tối thiểu {r.label}</td><td className={td}>{vnd(r.wage)} → trần đóng BHTN {vnd(r.wage * pit.insurance.capMultiple)}/tháng</td></tr>)}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-slate-500">{pit.insurance.rateSources}. Lương tối thiểu vùng: {pit.insurance.regionalMinWageSource}.</p>
      </Card>

      <Card title="Hộ kinh doanh, cá nhân kinh doanh" sourceKeys={hh.sourceKeys}>
        <p className="mb-2">Doanh thu từ <strong>{vnd(hh.revenueThreshold)}</strong>/năm trở xuống: không chịu thuế GTGT, không nộp thuế TNCN. Giảm {hh.pitReduction.percentOff}% thuế TNCN năm 2026–2027 nếu doanh thu không quá {vnd(hh.pitReduction.maxRevenue)}/năm.</p>
        <table className="w-full min-w-[480px] border-collapse">
          <thead><tr><th className={th}>Ngành nghề</th><th className={th}>GTGT (trên doanh thu)</th><th className={th}>TNCN (trên phần vượt ngưỡng)</th></tr></thead>
          <tbody>{hh.sectors.map((s) => <tr key={s.id}><td className={td}>{s.label}</td><td className={td}>{s.vatRate == null ? '—' : pct(s.vatRate)}</td><td className={td}>{pct(s.pitRate)}</td></tr>)}</tbody>
        </table>
        <p className="mt-2">Tính theo thu nhập (doanh thu − chi phí): {hh.profitMethodRates.map((r) => `${r.label}: ${pct(r.rate)}`).join('; ')}.</p>
      </Card>

      <Card title="Thuế sử dụng đất phi nông nghiệp" sourceKeys={landTax.sourceKeys}>
        <table className="w-full min-w-[420px] border-collapse">
          <thead><tr><th className={th}>Loại đất / diện tích</th><th className={th}>Thuế suất/năm</th></tr></thead>
          <tbody>
            {landTax.residentialTiers.map((t) => <tr key={t.level}><td className={td}>Đất ở — {t.label.toLowerCase()}</td><td className={td}>{pct(t.rate)}</td></tr>)}
            {landTax.flatTypes.map((t) => <tr key={t.id}><td className={td}>{t.label}</td><td className={td}>{pct(t.rate)}</td></tr>)}
          </tbody>
        </table>
      </Card>

      <Card title="Lệ phí trước bạ" sourceKeys={fee.sourceKeys}>
        <table className="w-full min-w-[420px] border-collapse">
          <thead><tr><th className={th}>Tài sản</th><th className={th}>Mức thu</th></tr></thead>
          <tbody>
            <tr><td className={td}>Nhà, đất</td><td className={td}>{pct(fee.realEstateRate)}</td></tr>
            <tr><td className={td}>Xe máy — lần đầu / lần 2 trở đi</td><td className={td}>{pct(fee.motorbike.firstRate)} / {pct(fee.motorbike.subsequentRate)}</td></tr>
            <tr><td className={td}>Ô tô chở người từ 9 chỗ trở xuống — lần đầu</td><td className={td}>{pct(fee.car.passengerUpTo9FirstRate)} (HĐND tỉnh được tăng tối đa đến {pct(fee.car.passengerUpTo9FirstRate * (1 + fee.car.passengerMaxLocalIncrease))})</td></tr>
            <tr><td className={td}>Pick-up chở hàng, ô tô tải VAN — lần đầu</td><td className={td}>{pct(fee.car.pickupVanFactor)} mức thu của ô tô chở người từ 9 chỗ trở xuống</td></tr>
            <tr><td className={td}>Ô tô điện chạy pin — lần đầu</td><td className={td}>{pct(fee.car.batteryElectricFirstRate)} (đến hết {fee.car.batteryElectricZeroThrough.split('-').reverse().join('/')})</td></tr>
            <tr><td className={td}>Ô tô khác, rơ moóc, sơ mi rơ moóc</td><td className={td}>{pct(fee.car.generalRate)}</td></tr>
            <tr><td className={td}>Ô tô — lần 2 trở đi</td><td className={td}>{pct(fee.car.subsequentRate)} (thống nhất toàn quốc)</td></tr>
          </tbody>
        </table>
      </Card>

      <Card title="Thuế thu nhập doanh nghiệp" sourceKeys={cit.sourceKeys}>
        <table className="w-full min-w-[420px] border-collapse">
          <tbody>
            <tr><td className={td}>Thuế suất phổ thông</td><td className={td}>{pct(cit.standardRate)}</td></tr>
            {cit.smallBusinessRates.map((r) => <tr key={r.rate}><td className={td}>{r.label}</td><td className={td}>{pct(r.rate)}</td></tr>)}
            <tr><td className={td}>Tổng doanh thu năm không quá {vnd(cit.exemptRevenueThreshold)}</td><td className={td}>Miễn thuế</td></tr>
            <tr><td className={td}>Tổng doanh thu năm không quá {vnd(cit.reduction.maxRevenue)} (năm 2026–2027)</td><td className={td}>Giảm {cit.reduction.percentOff}% số thuế phải nộp</td></tr>
            {cit.incentiveRates.filter((i) => i.rate != null).map((i) => <tr key={i.id}><td className={td}>{i.label}</td><td className={td}>{pct(i.rate)}</td></tr>)}
          </tbody>
        </table>
      </Card>

      <Card title="Hạn nộp hồ sơ khai thuế và nộp thuế" sourceKeys={lookup.deadlines.sourceKeys}>
        <table className="w-full min-w-[480px] border-collapse">
          <thead><tr><th className={th}>Nội dung</th><th className={th}>Thời hạn</th></tr></thead>
          <tbody>{lookup.deadlines.rows.map((r) => <tr key={r.item}><td className={td}>{r.item}</td><td className={td}>{r.deadline}</td></tr>)}</tbody>
        </table>
      </Card>

      <Card title="Tiền chậm nộp thuế" sourceKeys={lateInterest.sourceKeys}>
        <p>Tiền chậm nộp = số tiền thuế chậm nộp × <strong>{pct(lateInterest.dailyRate)}/ngày</strong> × số ngày chậm nộp.</p>
        <div className="no-print mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Số tiền thuế chậm nộp"><MoneyInput value={amount} onChange={setAmount} /></Field>
          <Field label="Số ngày chậm nộp"><MoneyInput value={days} onChange={setDays} suffix="ngày" /></Field>
        </div>
        <p className="mt-3 rounded-lg bg-emerald-50 p-3">{num(amount)} × {pct(lateInterest.dailyRate)} × {num(days)} ngày = <strong data-testid="late-interest">{vnd(calcLateInterest(amount, days))}</strong></p>
      </Card>

      <Card title="Mức phạt chậm nộp hồ sơ khai thuế" sourceKeys={lookup.lateFilingFines.sourceKeys}>
        <table className="w-full min-w-[480px] border-collapse">
          <thead><tr><th className={th}>Hành vi</th><th className={th}>Mức phạt</th></tr></thead>
          <tbody>{lookup.lateFilingFines.rows.map((r) => <tr key={r.behavior}><td className={td}>{r.behavior}</td><td className={td}>{r.fine}</td></tr>)}</tbody>
        </table>
        <p className="mt-2">{lookup.lateFilingFines.note}</p>
      </Card>

      <Card title="Nguồn chính thức">
        <ul className="list-disc space-y-1 pl-5">
          {['gdt', 'mof', 'etax'].map((k) => <li key={k}><a className="text-emerald-800 underline" href={config.sources[k].url} target="_blank" rel="noopener noreferrer">{config.sources[k].label}</a></li>)}
        </ul>
      </Card>
      <Disclaimer />
    </div>
  )
}

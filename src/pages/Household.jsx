import config from '../config/taxConfig.json'
import CalcPage from '../components/CalcPage.jsx'
import { useCalcInput } from '../lib/hooks.js'
import { Field, MoneyInput, Select, Toggle } from '../components/ui.jsx'
import { calcHousehold } from '../lib/calc.js'
import { num, pct } from '../lib/format.js'

const c = config.household
const defaults = { revenue: 2000000000, sector: 'goods', method: 'ratio', expenses: '', vatReduction: true, pitReduction: true }
const examples = [
  { title: 'Tạp hóa doanh thu 2 tỷ/năm', input: { revenue: 2000000000, sector: 'goods' } },
  { title: 'Quán ăn doanh thu 1,5 tỷ/năm', input: { revenue: 1500000000, sector: 'production' } },
  { title: 'Cho thuê nhà 1,2 tỷ/năm', input: { revenue: 1200000000, sector: 'property-rental' } },
  { title: 'Doanh thu 800 triệu/năm (dưới ngưỡng)', input: { revenue: 800000000, sector: 'service' } },
  { title: 'Dịch vụ 5 tỷ, chi phí 4,2 tỷ', input: { revenue: 5000000000, sector: 'service', method: 'profit', expenses: 4200000000 } },
]

export default function Household() {
  const [input, set, replace] = useCalcInput(defaults)
  const sector = c.sectors.find((s) => s.id === input.sector) || c.sectors[0]
  const revenue = Number(input.revenue) || 0
  const mustProfit = revenue > c.ratioMethodMaxRevenue && !sector.ratioOnly
  const extra = (
    <section className="rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-sm">
      <h2 className="mb-2 text-lg font-semibold text-slate-900">Tỷ lệ % theo ngành nghề</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] border-collapse">
          <thead><tr className="bg-slate-100 text-left"><th className="border border-slate-200 px-2 py-1.5">Ngành nghề</th><th className="border border-slate-200 px-2 py-1.5">GTGT</th><th className="border border-slate-200 px-2 py-1.5">TNCN</th></tr></thead>
          <tbody>{c.sectors.map((s) => <tr key={s.id}><td className="border border-slate-200 px-2 py-1.5">{s.label}</td><td className="border border-slate-200 px-2 py-1.5">{s.vatRate == null ? '—' : pct(s.vatRate)}</td><td className="border border-slate-200 px-2 py-1.5">{pct(s.pitRate)}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="mt-2 text-slate-600">Từ 01/01/2026 đã bỏ thuế khoán và lệ phí môn bài: hộ kinh doanh tự kê khai theo doanh thu thực tế. Thuế GTGT tính trên toàn bộ doanh thu; thuế TNCN theo tỷ lệ chỉ tính trên phần doanh thu vượt {num(c.revenueThreshold)} đ.</p>
    </section>
  )
  return (
    <CalcPage title="Thuế hộ kinh doanh, cá nhân kinh doanh" intro={`Tính thuế GTGT và thuế TNCN của hộ kinh doanh theo quy định năm 2026: doanh thu từ ${num(c.revenueThreshold)} đ/năm trở xuống không phải nộp thuế.`} path="/thue-ho-kinh-doanh" input={input} replace={replace} examples={examples} calc={calcHousehold} sourceKeys={c.sourceKeys} effective={c.effective} extra={extra}>
      <Field label="Doanh thu cả năm" hint="Tổng tiền bán hàng, cung ứng dịch vụ trong năm dương lịch.">
        <MoneyInput value={input.revenue} onChange={(v) => set({ revenue: v })} aria-label="Doanh thu" />
      </Field>
      <Field label="Ngành nghề kinh doanh">
        <Select value={input.sector} onChange={(v) => set({ sector: v })} options={c.sectors.map((s) => ({ value: s.id, label: s.label }))} />
      </Field>
      {!sector.ratioOnly && (
        <Field label="Cách tính thuế TNCN" hint={mustProfit ? `Doanh thu trên ${num(c.ratioMethodMaxRevenue)} đ bắt buộc tính theo thu nhập.` : `Doanh thu đến ${num(c.ratioMethodMaxRevenue)} đ được chọn một trong hai cách.`}>
          <Select value={mustProfit ? 'profit' : input.method} disabled={mustProfit} onChange={(v) => set({ method: v })} options={[{ value: 'ratio', label: 'Tỷ lệ % trên doanh thu vượt ngưỡng' }, { value: 'profit', label: '(Doanh thu − chi phí) × thuế suất' }]} />
        </Field>
      )}
      {(mustProfit || (input.method === 'profit' && !sector.ratioOnly)) && (
        <Field label="Chi phí hợp lý cả năm" hint="Chi phí thực tế liên quan đến kinh doanh, có hóa đơn, chứng từ.">
          <MoneyInput value={input.expenses} onChange={(v) => set({ expenses: v })} />
        </Field>
      )}
      {sector.vatReductionEligible && <Toggle checked={input.vatReduction !== false} onChange={(v) => set({ vatReduction: v })} label={`Hàng hóa, dịch vụ được giảm ${c.vatReduction.percentOff}% mức tỷ lệ tính thuế GTGT đến hết 31/12/2026. ${c.vatReduction.note}`} />}
      <Toggle checked={input.pitReduction !== false} onChange={(v) => set({ pitReduction: v })} label={`Áp dụng giảm ${c.pitReduction.percentOff}% thuế TNCN năm 2026–2027 (doanh thu năm không quá ${num(c.pitReduction.maxRevenue)} đ).`} />
    </CalcPage>
  )
}

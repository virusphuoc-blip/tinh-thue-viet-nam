import config from '../config/taxConfig.json'
import CalcPage from '../components/CalcPage.jsx'
import { useCalcInput } from '../lib/hooks.js'
import { Field, MoneyInput, Select, Toggle } from '../components/ui.jsx'
import { calcCIT } from '../lib/calc.js'
import { num, pct } from '../lib/format.js'

const c = config.cit
const defaults = { revenue: 2500000000, priorRevenue: '', taxableIncome: 300000000, incentive: 'none', smallEligible: true, exemptEligible: true, reductionEligible: true }
const examples = [
  { title: 'Doanh thu 2,5 tỷ, lãi 300 triệu (15%)', input: { revenue: 2500000000, taxableIncome: 300000000 } },
  { title: 'Doanh thu 20 tỷ, lãi 1 tỷ (17%)', input: { revenue: 20000000000, taxableIncome: 1000000000 } },
  { title: 'Doanh thu 80 tỷ, lãi 5 tỷ (20%)', input: { revenue: 80000000000, taxableIncome: 5000000000 } },
  { title: 'Doanh thu 900 triệu (được miễn)', input: { revenue: 900000000, taxableIncome: 120000000 } },
]

export default function Cit() {
  const [input, set, replace] = useCalcInput(defaults)
  return (
    <CalcPage title="Thuế thu nhập doanh nghiệp (TNDN)" intro={`Tính thuế TNDN cho doanh nghiệp nhỏ: thuế suất ${c.smallBusinessRates.map((r) => pct(r.rate)).join(', ')} hoặc ${pct(c.standardRate)}, miễn thuế khi doanh thu không quá ${num(c.exemptRevenueThreshold)} đ và giảm ${c.reduction.percentOff}% năm 2026–2027.`} path="/thue-tndn" input={input} replace={replace} examples={examples} calc={calcCIT} sourceKeys={c.sourceKeys} effective={c.effective}>
      <Field label="Tổng doanh thu năm tính thuế">
        <MoneyInput value={input.revenue} onChange={(v) => set({ revenue: v })} aria-label="Doanh thu" />
      </Field>
      <Field label="Tổng doanh thu năm trước liền kề" hint="Dùng để xác định thuế suất 15% hoặc 17%. Để trống nếu bằng năm nay hoặc doanh nghiệp mới thành lập.">
        <MoneyInput value={input.priorRevenue} onChange={(v) => set({ priorRevenue: v })} placeholder={num(input.revenue)} />
      </Field>
      <Field label="Thu nhập tính thuế" hint="Doanh thu − chi phí được trừ + thu nhập khác − thu nhập miễn thuế − lỗ kết chuyển.">
        <MoneyInput value={input.taxableIncome} onChange={(v) => set({ taxableIncome: v })} />
      </Field>
      <Field label="Ưu đãi thuế suất (nếu có)">
        <Select value={input.incentive} onChange={(v) => set({ incentive: v })} options={c.incentiveRates.map((i) => ({ value: i.id, label: i.label }))} />
      </Field>
      <Toggle checked={input.smallEligible !== false} onChange={(v) => set({ smallEligible: v })} label="Đủ điều kiện áp dụng thuế suất 15%/17% (không phải công ty con hoặc công ty liên kết của doanh nghiệp không đủ điều kiện)." />
      <Toggle checked={input.exemptEligible !== false} onChange={(v) => set({ exemptEligible: v })} label={`Đủ điều kiện miễn thuế khi tổng doanh thu năm không quá ${num(c.exemptRevenueThreshold)} đ.`} />
      <Toggle checked={input.reductionEligible !== false} onChange={(v) => set({ reductionEligible: v })} label={`Áp dụng giảm ${c.reduction.percentOff}% thuế TNDN năm 2026–2027 (tổng doanh thu năm không quá ${num(c.reduction.maxRevenue)} đ).`} />
    </CalcPage>
  )
}

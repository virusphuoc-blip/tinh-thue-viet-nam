import config from '../config/taxConfig.json'
import CalcPage from '../components/CalcPage.jsx'
import { useCalcInput } from '../lib/hooks.js'
import { Field, MoneyInput, Select } from '../components/ui.jsx'
import { calcLandTax } from '../lib/calc.js'
import { pct } from '../lib/format.js'

const c = config.landTax
const defaults = { landType: 'residential', area: 150, quota: 100, price: 20000000, reductionPct: '' }
const examples = [
  { title: 'Đất ở 80 m² trong hạn mức, giá 30 triệu/m²', input: { area: 80, quota: 120, price: 30000000 } },
  { title: 'Đất ở 500 m², hạn mức 100 m², giá 10 triệu/m²', input: { area: 500, quota: 100, price: 10000000 } },
  { title: 'Căn hộ chung cư, 20 m² đất phân bổ', input: { landType: 'apartment', area: 20, price: 40000000 } },
  { title: 'Đất kinh doanh 200 m²', input: { landType: 'business', area: 200, price: 15000000 } },
]

export default function Land() {
  const [input, set, replace] = useCalcInput(defaults)
  const residential = input.landType === 'residential'
  return (
    <CalcPage title="Thuế sử dụng đất phi nông nghiệp (thuế đất ở)" intro="Tính thuế đất ở hằng năm theo diện tích, giá đất trong bảng giá của tỉnh và hạn mức đất ở, theo biểu lũy tiến 3 bậc." path="/thue-dat" input={input} replace={replace} examples={examples} calc={calcLandTax} sourceKeys={c.sourceKeys} effective={c.effective}>
      <Field label="Loại đất">
        <Select value={input.landType} onChange={(v) => set({ landType: v })} options={[{ value: 'residential', label: 'Đất ở (nhà riêng lẻ)' }, ...c.flatTypes.map((t) => ({ value: t.id, label: `${t.label} — ${pct(t.rate)}` }))]} />
      </Field>
      <Field label="Diện tích đất tính thuế" hint={input.landType === 'apartment' ? 'Chung cư: diện tích căn hộ × hệ số phân bổ (diện tích đất xây dựng ÷ tổng diện tích nhà của các hộ).' : 'Diện tích đất thực tế sử dụng.'}>
        <MoneyInput value={input.area} onChange={(v) => set({ area: v })} suffix="m²" aria-label="Diện tích" />
      </Field>
      {residential && (
        <Field label="Hạn mức đất ở tại địa phương" hint="Hạn mức giao đất ở do UBND cấp tỉnh quy định (xem trong thông báo nộp thuế).">
          <MoneyInput value={input.quota} onChange={(v) => set({ quota: v })} suffix="m²" />
        </Field>
      )}
      <Field label="Giá 1 m² đất" hint="Theo bảng giá đất do UBND cấp tỉnh ban hành, ổn định theo chu kỳ 5 năm.">
        <MoneyInput value={input.price} onChange={(v) => set({ price: v })} suffix="đ/m²" />
      </Field>
      <Field label="Tỷ lệ miễn, giảm thuế (nếu có)" hint="Ví dụ: 50 nếu được giảm 50%; 100 nếu được miễn (hộ nghèo, người có công, địa bàn đặc biệt khó khăn...).">
        <MoneyInput value={input.reductionPct} onChange={(v) => set({ reductionPct: v === '' ? '' : Math.min(100, v) })} suffix="%" />
      </Field>
      <p className="text-xs text-slate-500">Hạn nộp: {c.annualDeadline}.</p>
    </CalcPage>
  )
}

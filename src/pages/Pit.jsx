import config from '../config/taxConfig.json'
import CalcPage from '../components/CalcPage.jsx'
import { useCalcInput } from '../lib/hooks.js'
import { Field, MoneyInput, Segmented, Select, inputCls } from '../components/ui.jsx'
import { calcPIT } from '../lib/calc.js'
import { num } from '../lib/format.js'

const c = config.pit
const defaults = { mode: 'month', gross: 30000000, insuranceMode: 'auto', insuranceSalary: '', insuranceManual: '', dependents: 1, region: 'I', periodId: c.insurance.defaultPeriodId, otherDeduction: '' }
const examples = [
  { title: 'Lương 30 triệu/tháng, 1 người phụ thuộc', input: { gross: 30000000, dependents: 1 } },
  { title: 'Lương 20 triệu/tháng, độc thân', input: { gross: 20000000, dependents: 0 } },
  { title: 'Lương 80 triệu/tháng, 2 người phụ thuộc', input: { gross: 80000000, dependents: 2 } },
  { title: 'Cả năm 600 triệu, 2 người phụ thuộc', input: { mode: 'year', gross: 600000000, dependents: 2 } },
]

export default function Pit() {
  const [input, set, replace] = useCalcInput(defaults)
  const yearly = input.mode === 'year'
  return (
    <CalcPage title="Thuế thu nhập cá nhân từ tiền lương, tiền công" intro={`Tính thuế TNCN theo biểu lũy tiến 5 bậc mới và mức giảm trừ gia cảnh ${num(c.deductions.selfMonthly)} đ/tháng áp dụng từ năm 2026 (cá nhân cư trú, có hợp đồng lao động).`} path="/thue-tncn" input={input} replace={replace} examples={examples} calc={calcPIT} sourceKeys={c.sourceKeys} effective={c.effective}>
      <Segmented value={input.mode} onChange={(v) => set({ mode: v, gross: v === 'year' ? (Number(input.gross) || 0) * 12 : Math.round((Number(input.gross) || 0) / 12) })} options={[{ value: 'month', label: 'Theo tháng' }, { value: 'year', label: 'Theo năm' }]} />
      <Field label={yearly ? 'Tổng thu nhập chịu thuế cả năm' : 'Thu nhập chịu thuế trong tháng (lương gộp)'} hint="Đã trừ các khoản được miễn thuế (ăn ca, phụ cấp độc hại, phần tăng thêm của lương làm đêm, làm thêm giờ...).">
        <MoneyInput value={input.gross} onChange={(v) => set({ gross: v })} aria-label="Thu nhập" />
      </Field>
      <Field label="Số người phụ thuộc" hint={`Mỗi người được giảm trừ ${num(c.deductions.dependentMonthly)} đ/tháng.`}>
        <input type="number" min="0" max="20" className={inputCls} value={input.dependents} onChange={(e) => set({ dependents: e.target.value === '' ? '' : Number(e.target.value) })} />
      </Field>
      <Field label="Bảo hiểm bắt buộc (BHXH, BHYT, BHTN)">
        <Select value={input.insuranceMode} onChange={(v) => set({ insuranceMode: v })} options={[{ value: 'auto', label: 'Tự tính 10,5% trên lương đóng bảo hiểm' }, { value: 'manual', label: 'Tôi tự nhập số tiền đã đóng' }, { value: 'none', label: 'Không đóng bảo hiểm' }]} />
      </Field>
      {input.insuranceMode === 'auto' && (
        <>
          <Field label="Lương đóng bảo hiểm mỗi tháng" hint="Để trống nếu đóng trên toàn bộ lương.">
            <MoneyInput value={input.insuranceSalary} onChange={(v) => set({ insuranceSalary: v })} placeholder={num(yearly ? (Number(input.gross) || 0) / 12 : input.gross)} />
          </Field>
          <Field label="Vùng lương tối thiểu" hint="Dùng để xác định mức trần đóng bảo hiểm thất nghiệp.">
            <Select value={input.region} onChange={(v) => set({ region: v })} options={c.insurance.regionalMinWages.map((r) => ({ value: r.id, label: `${r.label} — ${num(r.wage)} đ/tháng` }))} />
          </Field>
          {!yearly && (
            <Field label="Thời điểm trả lương" hint="Lương cơ sở quyết định mức trần đóng BHXH, BHYT.">
              <Select value={input.periodId} onChange={(v) => set({ periodId: v })} options={c.insurance.baseSalaryPeriods.map((p) => ({ value: p.id, label: `${p.label} (lương cơ sở ${num(p.baseSalary)} đ)` }))} />
            </Field>
          )}
        </>
      )}
      {input.insuranceMode === 'manual' && (
        <Field label={yearly ? 'Bảo hiểm đã đóng cả năm' : 'Bảo hiểm đã đóng trong tháng'}>
          <MoneyInput value={input.insuranceManual} onChange={(v) => set({ insuranceManual: v })} />
        </Field>
      )}
      <Field label="Giảm trừ khác (nếu có)" hint="Đóng góp từ thiện, nhân đạo, quỹ hưu trí tự nguyện theo quy định.">
        <MoneyInput value={input.otherDeduction} onChange={(v) => set({ otherDeduction: v })} />
      </Field>
    </CalcPage>
  )
}

import config from '../config/taxConfig.json'
import CalcPage from '../components/CalcPage.jsx'
import { useCalcInput } from '../lib/hooks.js'
import { Field, MoneyInput, Segmented, Select, inputCls } from '../components/ui.jsx'
import { calcPITRefund } from '../lib/calc.js'
import { num } from '../lib/format.js'

const c = config.pit
const defaults = { incomeMode: 'year', gross: 600000000, taxPaid: 30000000, dependents: 2, insuranceMode: 'manual', insuranceSalary: '', insuranceManual: '', region: 'I', otherDeduction: '' }
const examples = [
  { title: 'Cả năm 600 triệu, 2 người phụ thuộc, đã khấu trừ 30 triệu', input: { gross: 600000000, dependents: 2, taxPaid: 30000000 } },
  { title: 'Lương 25 triệu/tháng, bị khấu trừ 10% (30 triệu), chưa đăng ký giảm trừ', input: { incomeMode: 'month', gross: 25000000, dependents: 0, taxPaid: 30000000 } },
  { title: 'Cả năm 480 triệu, đóng bảo hiểm đủ, đã nộp 5 triệu', input: { gross: 480000000, dependents: 0, insuranceMode: 'auto', taxPaid: 5000000 } },
  { title: 'Cả năm 900 triệu, 1 người phụ thuộc, đã nộp 80 triệu', input: { gross: 900000000, dependents: 1, taxPaid: 80000000 } },
]

function Conditions() {
  return (
    <section className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950">
      <h2 className="mb-2 text-lg font-semibold">Lưu ý điều kiện hoàn thuế</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Phải có <strong>mã số thuế</strong> tại thời điểm nộp hồ sơ quyết toán.</li>
        <li>Đã <strong>quyết toán thuế TNCN</strong> của năm và có số thuế nộp thừa trên tờ khai quyết toán.</li>
        <li>Có <strong>tài khoản ngân hàng</strong> chính chủ để nhận tiền hoàn.</li>
        <li>Nộp hồ sơ qua <a className="underline" href={config.sources.etax.url} target="_blank" rel="noopener noreferrer">eTax (thuedientu.gdt.gov.vn)</a>, ứng dụng eTax Mobile hoặc trực tiếp tại cơ quan thuế; giữ chứng từ khấu trừ thuế để đối chiếu.</li>
        <li>Nếu ủy quyền cho nơi trả thu nhập quyết toán thay thì việc hoàn/bù trừ thực hiện qua nơi trả thu nhập.</li>
      </ul>
      <p className="mt-2">Số liệu chỉ mang tính tham khảo. Số thuế được hoàn chính thức do cơ quan thuế xác định sau khi kiểm tra hồ sơ; hãy đối chiếu với cơ quan thuế trước khi nộp.</p>
    </section>
  )
}

export default function PitRefund() {
  const [input, set, replace] = useCalcInput(defaults)
  const monthly = input.incomeMode === 'month'
  const yearGross = (Number(input.gross) || 0) * (monthly ? 12 : 1)
  return (
    <CalcPage title="Hoàn thuế thu nhập cá nhân (quyết toán năm)" intro="Nhập thu nhập cả năm và số thuế đã tạm nộp, đã khấu trừ để biết số thuế phải nộp thực tế, số tiền được hoàn hoặc phải nộp thêm. Dùng cùng biểu thuế và mức giảm trừ với máy tính thuế TNCN." path="/hoan-thue-tncn" input={input} replace={replace} examples={examples} calc={calcPITRefund} sourceKeys={[...c.sourceKeys, 'luatQlt', 'etax']} effective={c.effective} extra={<Conditions />}>
      <Segmented value={monthly ? 'month' : 'year'} onChange={(v) => v !== input.incomeMode && set({ incomeMode: v, gross: v === 'month' ? Math.round((Number(input.gross) || 0) / 12) : (Number(input.gross) || 0) * 12 })} options={[{ value: 'year', label: 'Nhập cả năm' }, { value: 'month', label: 'Thu nhập tháng × 12' }]} />
      <Field label={monthly ? 'Thu nhập chịu thuế mỗi tháng' : 'Tổng thu nhập chịu thuế cả năm'} hint={monthly ? `Cả năm: ${num(yearGross)} đ.` : 'Cộng thu nhập từ tiền lương, tiền công ở tất cả các nơi trong năm.'}>
        <MoneyInput value={input.gross} onChange={(v) => set({ gross: v })} aria-label="Thu nhập" />
      </Field>
      <Field label="Số thuế đã tạm nộp, đã khấu trừ trong năm" hint="Cộng số thuế trên các chứng từ khấu trừ thuế TNCN.">
        <MoneyInput value={input.taxPaid} onChange={(v) => set({ taxPaid: v })} aria-label="Thuế đã nộp" />
      </Field>
      <Field label="Số người phụ thuộc" hint={`Mỗi người được giảm trừ ${num(c.deductions.dependentMonthly)} đ/tháng, tính đủ 12 tháng.`}>
        <input type="number" min="0" max="20" className={inputCls} value={input.dependents} onChange={(e) => set({ dependents: e.target.value === '' ? '' : Number(e.target.value) })} />
      </Field>
      <Field label="Bảo hiểm bắt buộc (BHXH, BHYT, BHTN)">
        <Select value={input.insuranceMode} onChange={(v) => set({ insuranceMode: v })} options={[{ value: 'manual', label: 'Tôi nhập số tiền đã đóng cả năm' }, { value: 'auto', label: 'Tự tính 10,5% trên lương đóng bảo hiểm' }, { value: 'none', label: 'Không đóng bảo hiểm' }]} />
      </Field>
      {input.insuranceMode === 'manual' && (
        <Field label="Bảo hiểm bắt buộc đã đóng cả năm" hint="Phần người lao động đóng; để trống nếu không đóng.">
          <MoneyInput value={input.insuranceManual} onChange={(v) => set({ insuranceManual: v })} />
        </Field>
      )}
      {input.insuranceMode === 'auto' && (
        <>
          <Field label="Lương đóng bảo hiểm mỗi tháng" hint="Để trống nếu đóng trên toàn bộ lương.">
            <MoneyInput value={input.insuranceSalary} onChange={(v) => set({ insuranceSalary: v })} placeholder={num(yearGross / 12)} />
          </Field>
          <Field label="Vùng lương tối thiểu" hint="Dùng để xác định mức trần đóng bảo hiểm thất nghiệp.">
            <Select value={input.region} onChange={(v) => set({ region: v })} options={c.insurance.regionalMinWages.map((r) => ({ value: r.id, label: `${r.label} — ${num(r.wage)} đ/tháng` }))} />
          </Field>
        </>
      )}
      <Field label="Giảm trừ khác (nếu có)" hint="Đóng góp từ thiện, nhân đạo, quỹ hưu trí tự nguyện theo quy định.">
        <MoneyInput value={input.otherDeduction} onChange={(v) => set({ otherDeduction: v })} />
      </Field>
    </CalcPage>
  )
}

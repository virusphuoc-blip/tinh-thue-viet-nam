import config from '../config/taxConfig.json'
import CalcPage from '../components/CalcPage.jsx'
import { useCalcInput } from '../lib/hooks.js'
import { Field, MoneyInput, Segmented, Select } from '../components/ui.jsx'
import { calcRegistrationFee } from '../lib/calc.js'
import { pct } from '../lib/format.js'

const c = config.registrationFee
const defaults = { asset: 'car', carKind: 'passenger', time: 'first', localRate: c.car.passengerUpTo9FirstRate, value: 600000000 }
const examples = [
  { title: 'Ô tô 5 chỗ 600 triệu, đăng ký lần đầu (10%)', input: { asset: 'car', carKind: 'passenger', time: 'first', localRate: 0.1, value: 600000000 } },
  { title: 'Ô tô 5 chỗ 600 triệu tại Hà Nội (12%)', input: { asset: 'car', carKind: 'passenger', time: 'first', localRate: 0.12, value: 600000000 } },
  { title: 'Xe máy 40 triệu, lần đầu', input: { asset: 'motorbike', time: 'first', value: 40000000 } },
  { title: 'Nhà đất 2 tỷ', input: { asset: 'realEstate', value: 2000000000 } },
  { title: 'Ô tô cũ 400 triệu, sang tên', input: { asset: 'car', carKind: 'passenger', time: 'subsequent', value: 400000000 } },
  { title: 'Ô tô điện 800 triệu, lần đầu', input: { asset: 'car', carKind: 'electric', time: 'first', value: 800000000 } },
]

export default function Fee() {
  const [input, set, replace] = useCalcInput(defaults)
  const isCar = input.asset === 'car'
  const first = input.time !== 'subsequent'
  return (
    <CalcPage title="Lệ phí trước bạ xe máy, ô tô, nhà đất" intro="Tính lệ phí trước bạ khi đăng ký quyền sở hữu, quyền sử dụng: giá tính lệ phí trước bạ nhân với mức thu theo tỷ lệ %." path="/le-phi-truoc-ba" input={input} replace={replace} examples={examples} calc={calcRegistrationFee} sourceKeys={c.sourceKeys} effective={c.effective}>
      <Field label="Loại tài sản">
        <Select value={input.asset} onChange={(v) => set({ asset: v })} options={[{ value: 'car', label: 'Ô tô' }, { value: 'motorbike', label: 'Xe máy' }, { value: 'realEstate', label: `Nhà, đất — ${pct(c.realEstateRate)}` }]} />
      </Field>
      {input.asset !== 'realEstate' && (
        <Segmented value={first ? 'first' : 'subsequent'} onChange={(v) => set({ time: v })} options={[{ value: 'first', label: 'Đăng ký lần đầu' }, { value: 'subsequent', label: 'Lần 2 trở đi (xe cũ)' }]} />
      )}
      {isCar && first && (
        <Field label="Loại ô tô">
          <Select value={input.carKind} onChange={(v) => set({ carKind: v })} options={[{ value: 'passenger', label: 'Ô tô chở người từ 9 chỗ trở xuống' }, { value: 'pickup', label: 'Pick-up chở hàng, ô tô tải VAN' }, { value: 'electric', label: 'Ô tô điện chạy pin' }, { value: 'other', label: 'Ô tô tải, ô tô khách từ 10 chỗ, loại khác' }]} />
        </Field>
      )}
      {isCar && first && (input.carKind === 'passenger' || input.carKind === 'pickup') && (
        <Field label="Mức thu lần đầu tại địa phương" hint="Do HĐND cấp tỉnh quyết định; hãy kiểm tra nghị quyết của tỉnh, thành nơi đăng ký xe.">
          <Select value={String(input.localRate)} onChange={(v) => set({ localRate: Number(v) })} options={c.car.localFirstRateOptions.map((o) => ({ value: String(o.rate), label: o.label }))} />
        </Field>
      )}
      <Field label="Giá tính lệ phí trước bạ" hint={input.asset === 'realEstate' ? 'Giá nhà, đất theo bảng giá của UBND cấp tỉnh; nếu giá trên hợp đồng cao hơn thì lấy giá hợp đồng.' : 'Giá theo Bảng giá tính lệ phí trước bạ (thường gần bằng giá niêm yết). Xe cũ: giá xe mới × tỷ lệ % chất lượng còn lại.'}>
        <MoneyInput value={input.value} onChange={(v) => set({ value: v })} aria-label="Giá tính lệ phí" />
      </Field>
    </CalcPage>
  )
}

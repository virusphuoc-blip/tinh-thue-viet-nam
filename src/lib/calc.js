import config from '../config/taxConfig.json'
import { vnd, num, pct } from './format.js'

const round = Math.round

/* ---------- Thuế TNCN từ tiền lương, tiền công ---------- */
export function progressiveTax(taxable, brackets, multiplier = 1) {
  const rows = []
  let prev = 0
  let total = 0
  for (const b of brackets) {
    const upper = b.upToMonthly == null ? Infinity : b.upToMonthly * multiplier
    const portion = Math.max(0, Math.min(taxable, upper) - prev)
    const tax = round(portion * b.rate)
    rows.push({ level: b.level, from: prev, to: upper, rate: b.rate, portion, tax })
    total += tax
    prev = upper
  }
  return { rows, total }
}

function monthlyInsurance(salary, baseSalary, regionWage, c) {
  const ins = c.insurance
  const capSocial = ins.capMultiple * baseSalary
  const capUnemp = ins.capMultiple * regionWage
  const baseSocial = Math.min(salary, capSocial)
  const baseUnemp = Math.min(salary, capUnemp)
  const bhxh = round(baseSocial * ins.employeeRates.bhxh)
  const bhyt = round(baseSocial * ins.employeeRates.bhyt)
  const bhtn = round(baseUnemp * ins.employeeRates.bhtn)
  return { capSocial, capUnemp, baseSocial, baseUnemp, bhxh, bhyt, bhtn, total: bhxh + bhyt + bhtn }
}

export function calcPIT(input, cfg = config) {
  const c = cfg.pit
  const yearly = input.mode === 'year'
  const months = yearly ? 12 : 1
  const gross = Number(input.gross) || 0
  const dependents = Math.max(0, Math.floor(Number(input.dependents) || 0))
  const otherDeduction = Number(input.otherDeduction) || 0
  const region = c.insurance.regionalMinWages.find((r) => r.id === input.region) || c.insurance.regionalMinWages[0]
  const rates = c.insurance.employeeRates
  const steps = []

  let insurance = 0
  if (input.insuranceMode === 'manual') {
    insurance = Number(input.insuranceManual) || 0
    steps.push({ label: 'Bảo hiểm bắt buộc (tự nhập)', formula: 'Số tiền BHXH, BHYT, BHTN người lao động đã đóng trong kỳ', value: insurance })
  } else if (input.insuranceMode === 'none') {
    steps.push({ label: 'Bảo hiểm bắt buộc', formula: 'Không tham gia bảo hiểm bắt buộc', value: 0 })
  } else {
    const salary = Number(input.insuranceSalary) || (yearly ? gross / 12 : gross)
    if (yearly) {
      for (const p of c.insurance.baseSalaryPeriods) {
        const n = p.toMonth - p.fromMonth + 1
        const m = monthlyInsurance(salary, p.baseSalary, region.wage, c)
        insurance += m.total * n
        steps.push({
          label: `Bảo hiểm ${p.label} (${n} tháng)`,
          formula: `[${num(m.baseSocial)} × (${pct(rates.bhxh)} + ${pct(rates.bhyt)}) + ${num(m.baseUnemp)} × ${pct(rates.bhtn)}] × ${n} — trần BHXH/BHYT ${num(m.capSocial)}, trần BHTN ${num(m.capUnemp)}`,
          value: m.total * n,
        })
      }
    } else {
      const p = c.insurance.baseSalaryPeriods.find((x) => x.id === input.periodId) || c.insurance.baseSalaryPeriods.find((x) => x.id === c.insurance.defaultPeriodId)
      const m = monthlyInsurance(salary, p.baseSalary, region.wage, c)
      insurance = m.total
      steps.push({ label: `BHXH ${pct(rates.bhxh)}`, formula: `${num(m.baseSocial)} × ${pct(rates.bhxh)} (trần ${c.insurance.capMultiple} × lương cơ sở ${num(p.baseSalary)} = ${num(m.capSocial)})`, value: m.bhxh })
      steps.push({ label: `BHYT ${pct(rates.bhyt)}`, formula: `${num(m.baseSocial)} × ${pct(rates.bhyt)}`, value: m.bhyt })
      steps.push({ label: `BHTN ${pct(rates.bhtn)}`, formula: `${num(m.baseUnemp)} × ${pct(rates.bhtn)} (trần ${c.insurance.capMultiple} × lương tối thiểu ${region.label} ${num(region.wage)} = ${num(m.capUnemp)})`, value: m.bhtn })
    }
  }

  const selfDeduction = c.deductions.selfMonthly * months
  const dependentDeduction = c.deductions.dependentMonthly * dependents * months
  steps.push({ label: 'Giảm trừ bản thân', formula: yearly ? `${num(c.deductions.selfMonthly)} × 12 tháng` : `${num(c.deductions.selfMonthly)} đ/tháng`, value: selfDeduction })
  steps.push({ label: `Giảm trừ người phụ thuộc (${dependents} người)`, formula: `${num(c.deductions.dependentMonthly)} × ${dependents}${yearly ? ' × 12 tháng' : ''}`, value: dependentDeduction })
  if (otherDeduction > 0) steps.push({ label: 'Giảm trừ khác (từ thiện, hưu trí tự nguyện...)', formula: 'Theo số người dùng nhập', value: otherDeduction })

  const totalDeduction = insurance + selfDeduction + dependentDeduction + otherDeduction
  const taxable = Math.max(0, gross - totalDeduction)
  steps.push({ label: 'Thu nhập tính thuế', formula: `${num(gross)} − ${num(insurance)} − ${num(selfDeduction)} − ${num(dependentDeduction)}${otherDeduction ? ` − ${num(otherDeduction)}` : ''}${gross - totalDeduction < 0 ? ' (âm → tính là 0)' : ''}`, value: taxable, strong: true })

  const { rows, total } = progressiveTax(taxable, c.brackets, months)
  const net = gross - insurance - total
  return {
    type: 'pit',
    steps,
    table: {
      title: `Thuế theo từng bậc (biểu lũy tiến từng phần${yearly ? ', tính theo năm' : ', tính theo tháng'})`,
      head: ['Bậc', 'Phần thu nhập tính thuế', 'Thuế suất', 'Thu nhập trong bậc', 'Thuế'],
      rows: rows.map((r) => [r.level, r.to === Infinity ? `Trên ${num(r.from)}` : `${r.from ? `Trên ${num(r.from)} đến` : 'Đến'} ${num(r.to)}`, pct(r.rate), num(r.portion), num(r.tax)]),
      foot: ['', 'Tổng thuế TNCN', '', num(taxable), num(total)],
    },
    summary: [
      { label: yearly ? 'Tổng thu nhập năm' : 'Thu nhập tháng', value: gross },
      { label: 'Bảo hiểm bắt buộc', value: insurance },
      { label: 'Thu nhập tính thuế', value: taxable },
      { label: 'Thuế TNCN phải nộp', value: total, main: true },
      { label: 'Thu nhập thực nhận', value: net, good: true },
    ],
    values: { insurance, selfDeduction, dependentDeduction, taxable, tax: total, net },
  }
}

/* ---------- Hoàn thuế TNCN (quyết toán năm) ---------- */
export function calcPITRefund(input, cfg = config) {
  const monthly = input.incomeMode === 'month'
  const entered = Number(input.gross) || 0
  const gross = monthly ? entered * 12 : entered
  const paid = Math.max(0, Number(input.taxPaid) || 0)
  // Dùng lại đúng phép tính thuế TNCN theo năm để số liệu khớp với máy tính TNCN.
  const base = calcPIT({ ...input, mode: 'year', gross }, cfg)
  const tax = base.values.tax
  const diff = paid - tax
  const steps = [
    { label: 'Tổng thu nhập chịu thuế cả năm', formula: monthly ? `${num(entered)} × 12 tháng` : 'Theo số người dùng nhập', value: gross },
    ...base.steps,
    { label: 'Thuế TNCN phải nộp cả năm', formula: 'Tổng thuế của các bậc trong biểu lũy tiến từng phần (xem bảng bên dưới)', value: tax, strong: true },
    { label: 'Số thuế đã tạm nộp, đã khấu trừ trong năm', formula: 'Theo chứng từ khấu trừ thuế / thư xác nhận thu nhập', value: paid },
    diff >= 0
      ? { label: diff > 0 ? 'Số thuế nộp thừa — được hoàn' : 'Đã nộp đủ, không phải nộp thêm', formula: `${num(paid)} − ${num(tax)}`, value: diff, strong: true }
      : { label: 'Số thuế còn thiếu — phải nộp thêm', formula: `${num(tax)} − ${num(paid)}`, value: -diff, strong: true },
  ]
  return {
    type: 'pit-refund',
    steps,
    table: base.table,
    summary: [
      { label: 'Tổng thu nhập năm', value: gross },
      { label: 'Thu nhập tính thuế', value: base.values.taxable },
      { label: 'Thuế TNCN phải nộp cả năm', value: tax },
      { label: 'Số thuế đã tạm nộp, khấu trừ', value: paid },
      diff >= 0
        ? { label: diff > 0 ? 'SỐ TIỀN ĐƯỢC HOÀN' : 'ĐÃ NỘP ĐỦ — KHÔNG HOÀN, KHÔNG NỘP THÊM', value: diff, main: true }
        : { label: 'SỐ PHẢI NỘP THÊM', value: -diff, main: true, warn: true },
    ],
    values: { ...base.values, gross, paid, refund: Math.max(0, diff), payMore: Math.max(0, -diff) },
  }
}

/* ---------- Hộ kinh doanh, cá nhân kinh doanh ---------- */
export function calcHousehold(input, cfg = config) {
  const c = cfg.household
  const revenue = Number(input.revenue) || 0
  const expenses = Number(input.expenses) || 0
  const sector = c.sectors.find((s) => s.id === input.sector) || c.sectors[0]
  const steps = []
  const notes = []
  const T = c.revenueThreshold

  if (revenue <= T) {
    steps.push({ label: 'So sánh với ngưỡng doanh thu', formula: `${num(revenue)} ≤ ${num(T)} → không chịu thuế GTGT, không phải nộp thuế TNCN`, value: 0, strong: true })
    notes.push('Vẫn phải thông báo doanh thu thực tế với cơ quan thuế chậm nhất ngày 31/01 năm sau.')
    return { type: 'household', steps, notes, summary: [{ label: 'Doanh thu năm', value: revenue }, { label: 'Thuế GTGT', value: 0 }, { label: 'Thuế TNCN', value: 0 }, { label: 'Tổng thuế phải nộp', value: 0, main: true }], values: { vat: 0, pit: 0, total: 0 } }
  }
  steps.push({ label: 'So sánh với ngưỡng doanh thu', formula: `${num(revenue)} > ${num(T)} → phải nộp thuế GTGT và thuế TNCN`, value: null })

  // GTGT
  let vat = 0
  if (sector.vatRate == null) {
    steps.push({ label: 'Thuế GTGT', formula: sector.vatNote, value: 0 })
  } else {
    const reduce = sector.vatReductionEligible && input.vatReduction !== false
    const rate = reduce ? sector.vatRate * c.vatReduction.factor : sector.vatRate
    vat = round(revenue * rate)
    steps.push({ label: 'Thuế GTGT', formula: reduce ? `${num(revenue)} × ${pct(sector.vatRate)} × ${pct(c.vatReduction.factor)} (giảm ${c.vatReduction.percentOff}% mức tỷ lệ đến hết 31/12/2026) = ${num(revenue)} × ${pct(rate)}` : `${num(revenue)} × ${pct(sector.vatRate)} (tính trên toàn bộ doanh thu)`, value: vat, strong: true })
  }

  // TNCN
  let method = input.method === 'profit' ? 'profit' : 'ratio'
  if (sector.ratioOnly) method = 'ratio'
  else if (revenue > c.ratioMethodMaxRevenue && method === 'ratio') {
    method = 'profit'
    notes.push(`Doanh thu trên ${num(c.ratioMethodMaxRevenue)} đ/năm bắt buộc tính thuế TNCN theo thu nhập (doanh thu − chi phí) × thuế suất.`)
  }
  let pitBefore = 0
  if (method === 'ratio') {
    pitBefore = round((revenue - T) * sector.pitRate)
    steps.push({ label: 'Thuế TNCN (theo tỷ lệ trên doanh thu)', formula: `(${num(revenue)} − ${num(T)}) × ${pct(sector.pitRate)} — chỉ tính trên phần doanh thu vượt ngưỡng`, value: pitBefore })
  } else {
    const r = c.profitMethodRates.find((x) => x.upToRevenue == null || revenue <= x.upToRevenue)
    const income = Math.max(0, revenue - expenses)
    pitBefore = round(income * r.rate)
    steps.push({ label: 'Thu nhập tính thuế', formula: `${num(revenue)} − ${num(expenses)} (doanh thu − chi phí hợp lý)`, value: income })
    steps.push({ label: 'Thuế TNCN (theo thu nhập)', formula: `${num(income)} × ${pct(r.rate)} (${r.label})`, value: pitBefore })
  }
  let pit = pitBefore
  const red = c.pitReduction
  if (revenue <= red.maxRevenue && input.pitReduction !== false) {
    const off = round(pitBefore * red.percentOff / 100)
    pit = pitBefore - off
    steps.push({ label: `Giảm ${red.percentOff}% thuế TNCN (Nghị quyết 43/2026/QH16)`, formula: `${num(pitBefore)} × ${red.percentOff}% — doanh thu năm không quá ${num(red.maxRevenue)}`, value: -off })
    steps.push({ label: 'Thuế TNCN phải nộp', formula: `${num(pitBefore)} − ${num(off)}`, value: pit, strong: true })
  }
  const total = vat + pit
  steps.push({ label: 'Tổng thuế phải nộp cả năm', formula: `${num(vat)} + ${num(pit)}`, value: total, strong: true })
  return {
    type: 'household', steps, notes,
    summary: [
      { label: 'Doanh thu năm', value: revenue },
      { label: 'Thuế GTGT', value: vat },
      { label: 'Thuế TNCN', value: pit },
      { label: 'Tổng thuế phải nộp', value: total, main: true },
      { label: 'Bình quân mỗi quý', value: total / 4 },
    ],
    values: { vat, pitBefore, pit, total, method },
  }
}

/* ---------- Thuế sử dụng đất phi nông nghiệp ---------- */
export function calcLandTax(input, cfg = config) {
  const c = cfg.landTax
  const area = Number(input.area) || 0
  const price = Number(input.price) || 0
  const steps = []
  let total = 0
  let table = null
  if (input.landType === 'residential' || !input.landType) {
    const quota = Number(input.quota) || 0
    const rows = []
    let prevArea = 0
    for (const t of c.residentialTiers) {
      const upper = t.upToQuotaMultiple == null ? Infinity : quota * t.upToQuotaMultiple
      // bậc 1: đến hạn mức; bậc 2: phần vượt không quá 3 lần hạn mức (đến 4 × hạn mức); bậc 3: còn lại
      const limit = t.level === 1 ? upper : t.upToQuotaMultiple == null ? Infinity : quota + upper
      const portion = Math.max(0, Math.min(area, limit) - prevArea)
      const tax = round(portion * price * t.rate)
      rows.push([t.level, t.label, pct(t.rate), `${num(portion)} m²`, num(tax)])
      steps.push({ label: `Bậc ${t.level}: ${t.label}`, formula: `${num(portion)} m² × ${num(price)} đ/m² × ${pct(t.rate)}`, value: tax })
      total += tax
      prevArea = limit
    }
    table = { title: 'Thuế theo từng bậc diện tích', head: ['Bậc', 'Diện tích tính thuế', 'Thuế suất', 'Diện tích trong bậc', 'Thuế/năm'], rows, foot: ['', 'Tổng', '', `${num(area)} m²`, num(total)] }
  } else {
    const t = c.flatTypes.find((x) => x.id === input.landType)
    total = round(area * price * t.rate)
    steps.push({ label: t.label, formula: `${num(area)} m² × ${num(price)} đ/m² × ${pct(t.rate)}`, value: total })
  }
  const exemptPct = Math.min(100, Math.max(0, Number(input.reductionPct) || 0))
  let payable = total
  if (exemptPct > 0) {
    const off = round(total * exemptPct / 100)
    payable = total - off
    steps.push({ label: `Miễn, giảm ${exemptPct}%`, formula: `${num(total)} × ${exemptPct}%`, value: -off })
  }
  steps.push({ label: 'Thuế phải nộp mỗi năm', formula: 'Diện tích tính thuế × giá 1 m² đất × thuế suất', value: payable, strong: true })
  return {
    type: 'land', steps, table,
    summary: [
      { label: 'Giá tính thuế (diện tích × giá đất)', value: area * price },
      { label: 'Thuế phải nộp mỗi năm', value: payable, main: true },
      { label: 'Nộp cho cả chu kỳ ổn định 5 năm', value: payable * 5 },
    ],
    values: { total, payable },
  }
}

/* ---------- Lệ phí trước bạ ---------- */
export function calcRegistrationFee(input, cfg = config) {
  const c = cfg.registrationFee
  const value = Number(input.value) || 0
  const first = input.time !== 'subsequent'
  let rate = 0
  let reason = ''
  if (input.asset === 'realEstate') {
    rate = c.realEstateRate
    reason = `Nhà, đất: ${pct(rate)}`
  } else if (input.asset === 'motorbike') {
    rate = first ? c.motorbike.firstRate : c.motorbike.subsequentRate
    reason = first ? `Xe máy nộp lệ phí trước bạ lần đầu: ${pct(rate)}` : `Xe máy nộp lệ phí trước bạ lần thứ 2 trở đi: ${pct(rate)}`
  } else {
    const car = c.car
    const local = Number(input.localRate) || car.passengerUpTo9FirstRate
    if (!first) {
      rate = car.subsequentRate
      reason = `Ô tô nộp lệ phí trước bạ lần thứ 2 trở đi: ${pct(rate)} (áp dụng thống nhất toàn quốc)`
    } else if (input.carKind === 'electric') {
      rate = car.batteryElectricFirstRate
      reason = `Ô tô điện chạy pin, lần đầu: ${pct(rate)}`
    } else if (input.carKind === 'pickup') {
      rate = local * car.pickupVanFactor
      reason = `Ô tô pick-up chở hàng, ô tô tải VAN, lần đầu: ${pct(car.pickupVanFactor)} × ${pct(local)} = ${pct(rate)}`
    } else if (input.carKind === 'other') {
      rate = car.generalRate
      reason = `Ô tô tải, ô tô khách từ 10 chỗ, rơ moóc, sơ mi rơ moóc...: ${pct(rate)}`
    } else {
      rate = local
      reason = `Ô tô chở người từ 9 chỗ trở xuống, lần đầu: ${pct(rate)} (mức do HĐND tỉnh quyết định, từ ${pct(car.passengerUpTo9FirstRate)} đến ${pct(car.passengerUpTo9FirstRate * (1 + car.passengerMaxLocalIncrease))})`
    }
  }
  const fee = round(value * rate)
  const steps = [
    { label: 'Giá tính lệ phí trước bạ', formula: input.asset === 'realEstate' ? 'Giá nhà, đất theo bảng giá của UBND cấp tỉnh (hoặc giá hợp đồng nếu cao hơn)' : 'Giá tại Bảng giá tính lệ phí trước bạ của cơ quan có thẩm quyền (xe cũ: giá × % chất lượng còn lại)', value },
    { label: 'Mức thu (tỷ lệ %)', formula: reason, value: null },
    { label: 'Lệ phí trước bạ phải nộp', formula: `${num(value)} × ${pct(rate)}`, value: fee, strong: true },
  ]
  return { type: 'fee', steps, summary: [{ label: 'Giá tính lệ phí', value }, { label: 'Mức thu', text: pct(rate) }, { label: 'Lệ phí trước bạ', value: fee, main: true }], values: { rate, fee } }
}

/* ---------- Thuế TNDN ---------- */
export function calcCIT(input, cfg = config) {
  const c = cfg.cit
  const revenue = Number(input.revenue) || 0
  const prior = input.priorRevenue === '' || input.priorRevenue == null ? revenue : Number(input.priorRevenue) || 0
  const income = Math.max(0, Number(input.taxableIncome) || 0)
  const steps = []
  const notes = []
  if (revenue <= c.exemptRevenueThreshold && input.exemptEligible !== false) {
    steps.push({ label: 'Miễn thuế TNDN', formula: `Tổng doanh thu năm ${num(revenue)} ≤ ${num(c.exemptRevenueThreshold)} → được miễn thuế TNDN (Nghị định 141/2026/NĐ-CP)`, value: 0, strong: true })
    notes.push('Không áp dụng cho doanh nghiệp là công ty con, công ty có quan hệ liên kết mà bên liên kết không đáp ứng điều kiện, và các khoản thu nhập không được ưu đãi.')
    return { type: 'cit', steps, notes, summary: [{ label: 'Thu nhập tính thuế', value: income }, { label: 'Thuế TNDN phải nộp', value: 0, main: true }], values: { rate: 0, tax: 0 } }
  }
  const inc = c.incentiveRates.find((x) => x.id === input.incentive)
  let rate = c.standardRate
  let reason = `Thuế suất phổ thông ${pct(c.standardRate)}`
  if (inc && inc.rate != null) {
    rate = inc.rate
    reason = inc.label
  } else if (input.smallEligible !== false) {
    const s = c.smallBusinessRates.find((x) => prior <= x.upToRevenue)
    if (s) {
      rate = s.rate
      reason = `${s.label} (doanh thu kỳ trước liền kề: ${num(prior)}) → ${pct(s.rate)}`
    } else reason += ` (doanh thu kỳ trước liền kề ${num(prior)} trên 50 tỷ đồng)`
  }
  steps.push({ label: 'Thu nhập tính thuế', formula: 'Thu nhập chịu thuế − thu nhập miễn thuế − lỗ được chuyển (số người dùng nhập)', value: income })
  steps.push({ label: 'Xác định thuế suất', formula: reason, value: null })
  const before = round(income * rate)
  steps.push({ label: 'Thuế TNDN theo thuế suất', formula: `${num(income)} × ${pct(rate)}`, value: before })
  let tax = before
  const red = c.reduction
  if (revenue <= red.maxRevenue && input.reductionEligible !== false) {
    const off = round(before * red.percentOff / 100)
    tax = before - off
    steps.push({ label: `Giảm ${red.percentOff}% thuế TNDN (Nghị quyết 43/2026/QH16)`, formula: `${num(before)} × ${red.percentOff}% — tổng doanh thu năm không quá ${num(red.maxRevenue)}`, value: -off })
  }
  steps.push({ label: 'Thuế TNDN phải nộp', formula: tax === before ? `${num(before)}` : `${num(before)} − ${num(before - tax)}`, value: tax, strong: true })
  return {
    type: 'cit', steps, notes,
    summary: [
      { label: 'Thu nhập tính thuế', value: income },
      { label: 'Thuế suất áp dụng', text: pct(rate) },
      { label: 'Thuế TNDN phải nộp', value: tax, main: true },
      { label: 'Lợi nhuận sau thuế', value: income - tax, good: true },
    ],
    values: { rate, before, tax },
  }
}

/* ---------- Tiền chậm nộp ---------- */
export function calcLateInterest(amount, days, cfg = config) {
  return round((Number(amount) || 0) * cfg.lateInterest.dailyRate * (Number(days) || 0))
}

export { vnd }

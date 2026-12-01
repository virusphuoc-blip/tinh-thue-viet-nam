import { describe, it, expect } from 'vitest'
import { calcPIT, calcPITRefund, calcHousehold, calcLandTax, calcRegistrationFee, calcCIT, calcLateInterest } from './calc.js'

describe('TNCN tiền lương', () => {
  it('30 triệu/tháng, 1 NPT, vùng I, từ 7/2026', () => {
    const r = calcPIT({ mode: 'month', gross: 30000000, dependents: 1, region: 'I', periodId: 'h2-2026', insuranceMode: 'auto' })
    // BH 10,5% × 30tr = 3.150.000; TNTT = 30 − 3,15 − 15,5 − 6,2 = 5,15tr; thuế 5% = 257.500
    expect(r.values.insurance).toBe(3150000)
    expect(r.values.taxable).toBe(5150000)
    expect(r.values.tax).toBe(257500)
    expect(r.values.net).toBe(26592500)
  })
  it('trần bảo hiểm: 120 triệu/tháng', () => {
    const r = calcPIT({ mode: 'month', gross: 120000000, dependents: 0, region: 'I', periodId: 'h2-2026', insuranceMode: 'auto' })
    // BHXH+BHYT trên 50,6tr: 4.048.000 + 759.000; BHTN trên 106,2tr: 1.062.000
    expect(r.values.insurance).toBe(4048000 + 759000 + 1062000)
    const taxable = 120000000 - 5869000 - 15500000
    expect(r.values.taxable).toBe(taxable)
    // 0,5 + 2 + 6 + (98.631.000−60tr)×30%
    expect(r.values.tax).toBe(500000 + 2000000 + 6000000 + Math.round((taxable - 60000000) * 0.3))
  })
  it('không phải nộp khi thu nhập thấp', () => {
    const r = calcPIT({ mode: 'month', gross: 15000000, dependents: 0, region: 'I', insuranceMode: 'auto' })
    expect(r.values.tax).toBe(0)
  })
  it('theo năm: 600 triệu, 2 NPT, không bảo hiểm', () => {
    const r = calcPIT({ mode: 'year', gross: 600000000, dependents: 2, insuranceMode: 'none' })
    // TNTT = 600 − 186 − 148,8 = 265,2tr; thuế = 120×5% + 145,2×10% = 6 + 14,52 = 20,52tr
    expect(r.values.taxable).toBe(265200000)
    expect(r.values.tax).toBe(20520000)
  })
  it('bậc 5: thu nhập tính thuế 150 triệu/tháng', () => {
    const r = calcPIT({ mode: 'month', gross: 165500000, dependents: 0, insuranceMode: 'none' })
    expect(r.values.tax).toBe(500000 + 2000000 + 6000000 + 12000000 + 17500000)
  })
})

describe('Hộ kinh doanh', () => {
  it('doanh thu ≤ 1 tỷ: không nộp', () => {
    expect(calcHousehold({ revenue: 1000000000, sector: 'goods' }).values.total).toBe(0)
  })
  it('bán lẻ 2 tỷ, tỷ lệ', () => {
    const r = calcHousehold({ revenue: 2000000000, sector: 'goods', method: 'ratio' })
    expect(r.values.vat).toBe(16000000) // 2 tỷ × 1% × 80%
    expect(r.values.pitBefore).toBe(5000000) // 1 tỷ × 0,5%
    expect(r.values.pit).toBe(3500000)
    expect(r.values.total).toBe(19500000)
  })
  it('trên 3 tỷ buộc tính theo thu nhập 17%', () => {
    const r = calcHousehold({ revenue: 5000000000, expenses: 4500000000, sector: 'service', method: 'ratio' })
    expect(r.values.method).toBe('profit')
    expect(r.values.pitBefore).toBe(85000000)
    expect(r.values.pit).toBe(59500000)
    expect(r.values.vat).toBe(200000000)
  })
  it('cho thuê nhà 1,5 tỷ: không giảm GTGT', () => {
    const r = calcHousehold({ revenue: 1500000000, sector: 'property-rental' })
    expect(r.values.vat).toBe(75000000)
    expect(r.values.pit).toBe(17500000) // 500tr × 5% × 70%
  })
  it('trên 10 tỷ không giảm 30%', () => {
    const r = calcHousehold({ revenue: 12000000000, expenses: 11000000000, sector: 'goods', method: 'profit' })
    expect(r.values.pit).toBe(170000000)
  })
})

describe('Thuế đất phi nông nghiệp', () => {
  it('đất ở 3 bậc', () => {
    const r = calcLandTax({ landType: 'residential', area: 500, quota: 100, price: 10000000 })
    // 100×10tr×0,03% = 300.000; 300×10tr×0,07% = 2.100.000; 100×10tr×0,15% = 1.500.000
    expect(r.values.total).toBe(3900000)
  })
  it('trong hạn mức', () => {
    expect(calcLandTax({ landType: 'residential', area: 80, quota: 120, price: 20000000 }).values.total).toBe(480000)
  })
  it('đất kinh doanh', () => {
    expect(calcLandTax({ landType: 'business', area: 200, price: 5000000 }).values.total).toBe(300000)
  })
})

describe('Lệ phí trước bạ', () => {
  const f = (i) => calcRegistrationFee(i).values.fee
  it('nhà đất 0,5%', () => expect(f({ asset: 'realEstate', value: 2000000000 })).toBe(10000000))
  it('xe máy lần đầu 2%, lần sau 1%', () => {
    expect(f({ asset: 'motorbike', value: 40000000, time: 'first' })).toBe(800000)
    expect(f({ asset: 'motorbike', value: 40000000, time: 'subsequent' })).toBe(400000)
  })
  it('ô tô ≤9 chỗ', () => {
    expect(f({ asset: 'car', carKind: 'passenger', value: 600000000, time: 'first', localRate: 0.1 })).toBe(60000000)
    expect(f({ asset: 'car', carKind: 'passenger', value: 600000000, time: 'first', localRate: 0.12 })).toBe(72000000)
    expect(f({ asset: 'car', carKind: 'passenger', value: 600000000, time: 'subsequent', localRate: 0.12 })).toBe(12000000)
  })
  it('pick-up 60%, điện 0%, tải 2%', () => {
    expect(f({ asset: 'car', carKind: 'pickup', value: 800000000, time: 'first', localRate: 0.1 })).toBe(48000000)
    expect(f({ asset: 'car', carKind: 'electric', value: 800000000, time: 'first' })).toBe(0)
    expect(f({ asset: 'car', carKind: 'other', value: 800000000, time: 'first' })).toBe(16000000)
  })
})

describe('Thuế TNDN', () => {
  it('miễn khi doanh thu ≤ 1 tỷ', () => expect(calcCIT({ revenue: 900000000, taxableIncome: 100000000 }).values.tax).toBe(0))
  it('15% và giảm 30%', () => {
    const r = calcCIT({ revenue: 2500000000, taxableIncome: 300000000 })
    expect(r.values.before).toBe(45000000)
    expect(r.values.tax).toBe(31500000)
  })
  it('17%, không giảm khi DT > 10 tỷ', () => {
    const r = calcCIT({ revenue: 20000000000, taxableIncome: 1000000000 })
    expect(r.values.tax).toBe(170000000)
  })
  it('20% khi DT kỳ trước > 50 tỷ', () => {
    expect(calcCIT({ revenue: 60000000000, taxableIncome: 2000000000 }).values.tax).toBe(400000000)
  })
  it('ưu đãi 10%', () => {
    expect(calcCIT({ revenue: 20000000000, taxableIncome: 1000000000, incentive: 'i10' }).values.tax).toBe(100000000)
  })
})

it('tiền chậm nộp 0,03%/ngày', () => expect(calcLateInterest(10000000, 30)).toBe(90000))

describe('Hoàn thuế TNCN', () => {
  const base = { incomeMode: 'year', gross: 600000000, dependents: 2, insuranceMode: 'none' }
  it('nộp thừa → được hoàn', () => {
    // thuế cả năm 20.520.000; đã khấu trừ 30.000.000 → hoàn 9.480.000
    const r = calcPITRefund({ ...base, taxPaid: 30000000 })
    expect(r.values.tax).toBe(20520000)
    expect(r.values.refund).toBe(9480000)
    expect(r.values.payMore).toBe(0)
  })
  it('nộp thiếu → phải nộp thêm', () => {
    const r = calcPITRefund({ ...base, taxPaid: 15000000 })
    expect(r.values.refund).toBe(0)
    expect(r.values.payMore).toBe(5520000)
  })
  it('khớp với máy tính TNCN theo năm, kể cả khi nhập theo tháng và tự tính bảo hiểm', () => {
    const common = { dependents: 1, region: 'I', insuranceMode: 'auto', otherDeduction: 5000000 }
    const pit = calcPIT({ ...common, mode: 'year', gross: 480000000 })
    const refund = calcPITRefund({ ...common, incomeMode: 'month', gross: 40000000, taxPaid: 0 })
    expect(refund.values.tax).toBe(pit.values.tax)
    expect(refund.values.taxable).toBe(pit.values.taxable)
    expect(refund.values.payMore).toBe(pit.values.tax)
  })
  it('bảo hiểm tự nhập', () => {
    // 360tr − 37,8tr − 186tr = 136,2tr → 6tr + 1,62tr = 7,62tr
    const r = calcPITRefund({ incomeMode: 'year', gross: 360000000, dependents: 0, insuranceMode: 'manual', insuranceManual: 37800000, taxPaid: 10000000 })
    expect(r.values.tax).toBe(7620000)
    expect(r.values.refund).toBe(2380000)
  })
})

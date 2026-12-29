import { describe, expect, it } from 'vitest'
import { formatRand, parseAmount, parseWhole } from './format'
import { defaultState, evaluate, searchFromState, stateFromSearch, type FormState } from './form'

const now = new Date(2026, 11, 29)
const form = (patch: Partial<FormState>): FormState => ({ ...defaultState(now), ...patch })

describe('formatting', () => {
  it('formats rand with space thousands and a decimal point', () => {
    expect(formatRand(12345.67)).toBe('R\u00a012\u00a0345.67')
    expect(formatRand(0)).toBe('R\u00a00.00')
    expect(formatRand(-1485)).toBe('\u2212R\u00a01\u00a0485.00')
    expect(formatRand(-0.001)).toBe('R\u00a00.00')
    expect(formatRand(1234567.891)).toBe('R\u00a01\u00a0234\u00a0567.89')
  })

  it('parses amounts typed with a dot or a comma', () => {
    expect(parseAmount('12345.67')).toBe(12345.67)
    expect(parseAmount('12345,67')).toBe(12345.67)
    expect(parseAmount('R 12 345.67')).toBe(12345.67)
    expect(parseAmount('12,345.67')).toBe(12345.67)
    expect(parseAmount('12,345')).toBe(12345)
    expect(parseAmount('0')).toBe(0)
    expect(parseAmount('')).toBeUndefined()
    expect(parseAmount('abc')).toBeUndefined()
    expect(parseAmount('1.2.3')).toBeUndefined()
  })

  it('parses whole numbers only', () => {
    expect(parseWhole('40')).toBe(40)
    expect(parseWhole('4.5')).toBeUndefined()
    expect(parseWhole('')).toBeUndefined()
  })
})

describe('form evaluation', () => {
  // Ported from TaxYearSelectionTests.PayrollMonthChangesThe2022UifShownInTheForm.
  it('payroll month changes the 2022 UIF', () => {
    const base = { year: 2022, mode: 'salary' as const, amount: '16000' }
    expect(formatRand(evaluate(form({ ...base, month: 5 })).result!.employeeUif)).toBe(formatRand(148.72))
    expect(formatRand(evaluate(form({ ...base, month: 6 })).result!.employeeUif)).toBe(formatRand(160))
  })

  // Ported from TaxYearSelectionTests.BonusFrequencyChangesThePayeShownInTheForm.
  it('bonus frequency changes the PAYE', () => {
    const base = { year: 2027, mode: 'salary' as const, amount: '20000', bonus: '5000' }
    const oneOff = evaluate(form(base)).result!
    expect(formatRand(oneOff.paye)).toBe(formatRand(3015))
    expect(formatRand(oneOff.bonusPaye)).toBe(formatRand(900))
    const recurring = evaluate(form({ ...base, bonusRecurring: true })).result!
    expect(formatRand(recurring.paye)).toBe(formatRand(3381))
    expect(formatRand(recurring.bonusPaye)).toBe(formatRand(0))
  })

  it('fills in the two amounts that were not specified', () => {
    const fromSalary = evaluate(form({ year: 2027, mode: 'salary', amount: '20000' }))
    expect(fromSalary.amounts).toEqual({ salary: '20000', payout: '17707.88', cost: '20177.12' })
    const fromCost = evaluate(form({ year: 2027, mode: 'cost', amount: '20177.12' }))
    expect(fromCost.amounts).toEqual({ salary: '20000.00', payout: '17707.88', cost: '20177.12' })
    const fromPayout = evaluate(form({ year: 2027, mode: 'payout', amount: '17707.88' }))
    expect(fromPayout.amounts).toEqual({ salary: '20000.00', payout: '17707.88', cost: '20177.12' })
  })

  it('treats the salary as including medical aid when benefits are included', () => {
    const shared = { year: 2027, mode: 'salary' as const, medicalAid: '2000', dependents: '1' }
    const included = evaluate(form({ ...shared, amount: '20000', benefitsIncluded: true })).result!
    expect(included.basicSalary).toBe(18000)
    expect(included.earnings).toBe(20000)
    const excluded = evaluate(form({ ...shared, amount: '20000', benefitsIncluded: false })).result!
    expect(excluded.basicSalary).toBe(20000)

    const back = evaluate(form({ ...shared, mode: 'payout', amount: included.payout.toFixed(2) }))
    expect(back.amounts.salary).toBe('20000.00')
  })

  it('ignores medical aid when there are no dependents', () => {
    const e = evaluate(form({ mode: 'salary', amount: '20000', medicalAid: '2000', dependents: '0' }))
    expect(e.medicalAidIgnored).toBe(true)
    expect(e.result!.medical).toBe(0)
  })

  it('reports invalid fields without calculating', () => {
    const e = evaluate(form({ amount: 'abc', age: '12', bonus: '-1', dependents: 'x', medicalAid: '' }))
    expect(e.result).toBeUndefined()
    expect(Object.keys(e.fieldErrors).sort()).toEqual(['age', 'amount', 'bonus', 'dependents', 'medicalAid'])
  })

  it('shows nothing, and no error, while the amount is empty', () => {
    const e = evaluate(form({}))
    expect(e.result).toBeUndefined()
    expect(e.error).toBeUndefined()
    expect(e.fieldErrors).toEqual({})
  })

  it('reports a zero amount and an out-of-range amount as calculation errors', () => {
    expect(evaluate(form({ mode: 'salary', amount: '0', benefitsIncluded: false })).error).toMatch(/specified/)
    expect(evaluate(form({ mode: 'cost', amount: '5000000' })).error).toMatch(/R1 and R1 000 000/)
  })

  it('refuses an ambiguous payout with a one-off bonus', () => {
    const direct = evaluate(form({ year: 2027, mode: 'salary', amount: '20000', bonus: '5000', age: '40' }))
    const back = evaluate(
      form({ year: 2027, mode: 'payout', amount: String(direct.result!.payout), bonus: '5000', age: '40' }),
    )
    expect(back.result).toBeUndefined()
    expect(back.error).toMatch(/multiple salaries/)
  })
})

describe('URL state', () => {
  it('is empty for an untouched form', () => {
    expect(searchFromState(defaultState(now), now)).toBe('')
  })

  it('round-trips a calculation', () => {
    const state = form({
      mode: 'payout',
      amount: '17707.88',
      year: 2022,
      month: 4,
      age: '66',
      medicalAid: '2500',
      dependents: '3',
      bonus: '1000',
      bonusRecurring: true,
      benefitsIncluded: false,
    })
    expect(stateFromSearch(searchFromState(state, now), now)).toEqual(state)
  })

  it('always names the tax year once an amount is entered', () => {
    const search = searchFromState(form({ amount: '30000' }), now)
    expect(search).toBe('?amount=30000&year=2027')
    // Opened in a later tax year, the link still means 2027.
    expect(stateFromSearch(search, new Date(2027, 5, 1)).year).toBe(2027)
  })

  it('ignores unknown modes, years and months', () => {
    const state = stateFromSearch('?mode=bogus&year=1999&month=13', now)
    expect(state).toEqual(defaultState(now))
  })
})

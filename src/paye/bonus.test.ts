// Ported from SarsThing.Tests/BonusCalculationTests.cs.
import { describe, expect, it } from 'vitest'
import { calculate, NoSolutionError, type CalculationType } from './calculator'
import { getTaxYear } from './taxYears'

const y2027 = getTaxYear(2027)!
const y2022 = getTaxYear(2022)!

const run = (salary: number, bonus: number, recurring = false) =>
  calculate(
    y2027,
    { age: 40, monthlySalaryExcludingBenefits: salary, bonus, bonusIsRecurring: recurring },
    'salary',
  )

describe('bonus calculation', () => {
  it.each([
    [10000, 5000, 1215, 150, 13635, 15150],
    [20000, 5000, 3015, 177.12, 21807.88, 25177.12],
  ])('one-off bonus is included in tax, UIF, payout and cost (%d)', (salary, bonus, paye, uif, payout, cost) => {
    const result = run(salary, bonus)
    expect(result.bonusPaye).toBeCloseTo(900, 5)
    expect(result.paye).toBeCloseTo(paye, 5)
    expect(result.employeeUif).toBeCloseTo(uif, 5)
    expect(result.employerUif).toBeCloseTo(uif, 5)
    expect(result.payout).toBeCloseTo(payout, 5)
    expect(result.totalCostToCompany).toBeCloseTo(cost, 5)
  })

  it('one-off bonus uses unused annual rebate', () => {
    const result = run(8000, 5000)
    expect(result.bonusPaye).toBeCloseTo(360, 5)
    expect(result.paye).toBeCloseTo(360, 5)
  })

  it('bonus can push UIF remuneration above the monthly ceiling', () => {
    const result = run(14000, 5000)
    expect(result.employeeUif).toBeCloseTo(177.12, 5)
    expect(result.employerUif).toBeCloseTo(177.12, 5)
  })

  it('one-off bonus uses the annual bracket reached by the bonus', () => {
    const result = run(20000, 20000)
    expect(result.bonusPaye).toBeCloseTo(4792, 5)
    expect(result.paye).toBeCloseTo(6907, 5)
  })

  it('one-off bonus uses unused annual medical credit', () => {
    const result = calculate(
      y2027,
      { monthlySalaryExcludingBenefits: 8000, age: 40, bonus: 5000, numberOfDependents: 1 },
      'salary',
    )
    expect(result.paye).toBe(0)
  })

  it('one-off bonus uses additional medical credit for an older employee', () => {
    const result = calculate(
      y2027,
      { monthlySalaryExcludingBenefits: 20000, age: 65, medicalAid: 5000, numberOfDependents: 1, bonus: 60000 },
      'salary',
    )
    expect(result.bonusPaye).toBeCloseTo(15600, 5)
    expect(result.paye).toBeCloseTo(16501.874, 5)
  })

  it('recurring bonus uses monthly annualisation', () => {
    const result = run(20000, 5000, true)
    expect(result.paye).toBeCloseTo(3381, 5)
    expect(result.bonusPaye).toBe(0)
    expect(result.employeeUif).toBeCloseTo(177.12, 5)
    expect(result.payout).toBeCloseTo(21441.88, 5)
    expect(result.totalCostToCompany).toBeCloseTo(25177.12, 5)
  })

  it.each([false, true])('reverse calculations preserve bonus and frequency (recurring: %s)', (recurring) => {
    const direct = run(10000, 5000, recurring)
    for (const type of ['payout', 'cost'] as CalculationType[]) {
      const inverse = calculate(
        y2027,
        {
          age: 40,
          bonus: 5000,
          bonusIsRecurring: recurring,
          monthlyPayout: direct.payout,
          totalCostToCompany: direct.totalCostToCompany,
        },
        type,
      )
      expect(Math.abs(inverse.basicSalary - 10000)).toBeLessThanOrEqual(0.001)
      expect(inverse.bonus).toBe(5000)
      expect(Math.abs(inverse.paye - direct.paye)).toBeLessThanOrEqual(0.001)
      expect(Math.abs(inverse.employeeUif - direct.employeeUif)).toBeLessThanOrEqual(0.001)
    }
  })

  it('reverse payout rejects ambiguous one-off bonus results', () => {
    const direct = run(20000, 5000)
    expect(run(20057.142857, 5000).payout).toBeCloseTo(direct.payout, 5)
    expect(run(20494.594595, 5000).payout).toBeCloseTo(direct.payout, 5)
    expect(() => calculate(y2027, { age: 40, bonus: 5000, monthlyPayout: direct.payout }, 'payout')).toThrow(
      NoSolutionError,
    )
  })

  it.each([5, 6])('reverse one-off bonus preserves the historical payroll month (%d)', (month) => {
    const shared = { age: 65, medicalAid: 2000, numberOfDependents: 1, bonus: 3000, payrollMonth: month }
    const direct = calculate(y2022, { ...shared, monthlySalaryExcludingBenefits: 10000 }, 'salary')
    const inverse = calculate(y2022, { ...shared, monthlyPayout: direct.payout }, 'payout')
    expect(Math.abs(inverse.basicSalary - 10000)).toBeLessThanOrEqual(0.001)
    expect(Math.abs(inverse.employeeUif - direct.employeeUif)).toBeLessThanOrEqual(0.001)
    expect(Math.abs(inverse.paye - direct.paye)).toBeLessThanOrEqual(0.001)
  })
})

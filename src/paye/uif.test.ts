// Ported from SarsThing.Tests/UifCalculationTests.cs.
import { describe, expect, it } from 'vitest'
import { calculate, InvalidInputError, type CalculationType } from './calculator'
import { ALL_YEARS, getTaxYear } from './taxYears'

const y2027 = getTaxYear(2027)!
const y2022 = getTaxYear(2022)!

describe('UIF calculation', () => {
  it.each([
    [11910.57, 119.1057],
    [11881.19, 118.8119],
  ])('salary including medical aid produces 1%% UIF for both parties (%d)', (totalSalary, expectedUif) => {
    const result = calculate(
      y2027,
      { monthlySalaryExcludingBenefits: totalSalary - 2968, medicalAid: 2968, numberOfDependents: 1, age: 18 },
      'salary',
    )
    expect(result.employeeUif).toBeCloseTo(expectedUif, 6)
    expect(result.employerUif).toBeCloseTo(expectedUif, 6)
  })

  it.each([
    [2027, 14743, 177.11],
    [2027, 14744, 177.12],
    [2027, 14745, 177.12],
    [2022, 11903, 148.71],
    [2022, 11904, 148.72],
    [2022, 11905, 148.72],
  ])('%d: medical aid is included before applying the UIF cap (salary %d)', (year, basicSalary, expectedUif) => {
    const result = calculate(
      getTaxYear(year)!,
      {
        monthlySalaryExcludingBenefits: basicSalary,
        medicalAid: 2968,
        numberOfDependents: 1,
        age: 40,
        payrollMonth: 3,
      },
      'salary',
    )
    expect(result.employeeUif).toBeCloseTo(expectedUif, 6)
    expect(result.employerUif).toBeCloseTo(expectedUif, 6)
    expect(result.totalUif).toBeCloseTo(expectedUif * 2, 6)
  })

  it.each([
    [3, 148.72],
    [5, 148.72],
    [6, 160],
    [12, 160],
    [1, 160],
    [2, 160],
  ])('2022 uses the ceiling effective in payroll month %d', (month, expectedUif) => {
    const result = calculate(
      y2022,
      { monthlySalaryExcludingBenefits: 16000, age: 40, payrollMonth: month },
      'salary',
    )
    expect(result.employeeUif).toBeCloseTo(expectedUif, 5)
    expect(result.employerUif).toBeCloseTo(expectedUif, 5)
  })

  it.each([5, 6])('inverse calculations preserve the 2022 payroll month (%d)', (month) => {
    const direct = calculate(
      y2022,
      { monthlySalaryExcludingBenefits: 16000, age: 40, payrollMonth: month },
      'salary',
    )
    for (const type of ['payout', 'cost'] as CalculationType[]) {
      const inverse = calculate(
        y2022,
        {
          monthlyPayout: direct.payout,
          totalCostToCompany: direct.totalCostToCompany,
          age: 40,
          payrollMonth: month,
        },
        type,
      )
      expect(Math.abs(inverse.basicSalary - 16000), type).toBeLessThanOrEqual(0.001)
      expect(Math.abs(inverse.employeeUif - direct.employeeUif), type).toBeLessThanOrEqual(0.001)
    }
  })

  it.each([undefined, 0, 13])('2022 requires a valid payroll month (%s)', (month) => {
    expect(() =>
      calculate(y2022, { monthlySalaryExcludingBenefits: 16000, age: 40, payrollMonth: month }, 'salary'),
    ).toThrow(InvalidInputError)
  })

  it.each([8942.57, 16000])('inverse calculations preserve UIF with medical aid (%d)', (basicSalary) => {
    const shared = { medicalAid: 2968, numberOfDependents: 1, age: 40 }
    const direct = calculate(y2027, { ...shared, monthlySalaryExcludingBenefits: basicSalary }, 'salary')
    for (const type of ['payout', 'cost'] as CalculationType[]) {
      const inverse = calculate(
        y2027,
        { ...shared, monthlyPayout: direct.payout, totalCostToCompany: direct.totalCostToCompany },
        type,
      )
      expect(Math.abs(inverse.basicSalary - basicSalary), type).toBeLessThanOrEqual(0.001)
      expect(Math.abs(inverse.employeeUif - direct.employeeUif), type).toBeLessThanOrEqual(0.001)
      expect(Math.abs(inverse.employerUif - direct.employerUif), type).toBeLessThanOrEqual(0.001)
    }
  })

  it('a monthly salary below the cap produces 1% UIF for both parties in every year', () => {
    for (const parameters of ALL_YEARS) {
      const result = calculate(
        parameters,
        { monthlySalaryExcludingBenefits: 11910.57, age: 40, payrollMonth: 3 },
        'salary',
      )
      expect(result.employeeUif, `employee UIF in ${parameters.year}`).toBeCloseTo(119.1057, 6)
      expect(result.employerUif, `employer UIF in ${parameters.year}`).toBeCloseTo(119.1057, 6)
    }
  })
})

// Ported from SarsThing.Tests/TaxYearTests.cs and the year-selection parts of
// TaxYearSelectionTests.cs.
import { describe, expect, it } from 'vitest'
import { calculate, type CalculationResults } from './calculator'
import { ALL_YEARS, defaultTaxYear, getTaxYear, LATEST_YEAR, taxYearForDate, type TaxYear } from './taxYears'

type Row = [upper: number, base: number, rate: number, lower: number]

// Values from docs/paye.md: upper bound, base tax, marginal rate, lower bound.
const brackets2023: Row[] = [
  [226000, 0, 0.18, 0],
  [353100, 40680, 0.26, 226000],
  [488700, 73726, 0.31, 353100],
  [641400, 115762, 0.36, 488700],
  [817600, 170734, 0.39, 641400],
  [1731600, 239452, 0.41, 817600],
  [Infinity, 614192, 0.45, 1731600],
]
const brackets2024To2026: Row[] = [
  [237100, 0, 0.18, 0],
  [370500, 42678, 0.26, 237100],
  [512800, 77362, 0.31, 370500],
  [673000, 121475, 0.36, 512800],
  [857900, 179147, 0.39, 673000],
  [1817000, 251258, 0.41, 857900],
  [Infinity, 644489, 0.45, 1817000],
]
const brackets2027: Row[] = [
  [245100, 0, 0.18, 0],
  [383100, 44118, 0.26, 245100],
  [530200, 79998, 0.31, 383100],
  [695800, 125599, 0.36, 530200],
  [887000, 185215, 0.39, 695800],
  [1878600, 259783, 0.41, 887000],
  [Infinity, 666339, 0.45, 1878600],
]
const bracketsFor = (year: number) =>
  year === 2023 ? brackets2023 : year === 2027 ? brackets2027 : brackets2024To2026

const yearOf = (year: number): TaxYear => getTaxYear(year)!
const forIncome = (parameters: TaxYear, annualIncome: number, age: number): CalculationResults =>
  calculate(parameters, { monthlySalaryExcludingBenefits: annualIncome / 12, age }, 'salary')

describe('tax years', () => {
  it('covers 2016 to 2027 without gaps', () => {
    expect(ALL_YEARS.map((y) => y.year)).toEqual([
      2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027,
    ])
  })

  it.each([
    [2023, 16425, 9000, 2997, 91250, 141250, 157900],
    [2024, 17235, 9444, 3145, 95750, 148217, 165689],
    [2025, 17235, 9444, 3145, 95750, 148217, 165689],
    [2026, 17235, 9444, 3145, 95750, 148217, 165689],
    [2027, 17820, 9765, 3249, 99000, 153250, 171300],
  ])('%d contains all documented rates, rebates and thresholds', (year, pr, sr, tr, pt, st, tt) => {
    const p = yearOf(year)
    const expected = bracketsFor(year)
    expect(p.brackets).toHaveLength(expected.length)
    expect(p.primaryRebate).toBe(pr)
    expect(p.secondaryRebate).toBe(sr)
    expect(p.tertiaryRebate).toBe(tr)
    expect(p.secondaryRebateAge).toBe(65)
    expect(p.tertiaryRebateAge).toBe(75)
    expect(p.primaryThreshold).toBe(pt)
    expect(p.secondaryThreshold).toBe(st)
    expect(p.tertiaryThreshold).toBe(tt)
    expected.forEach(([upper, base, rate, lower], i) => {
      expect(p.brackets[i]).toEqual({ division: upper, appendage: base, rate, subtraction: lower })
    })
  })

  it.each([2023, 2024, 2025, 2026, 2027])('the calculator uses each documented bracket in %d', (year) => {
    const p = yearOf(year)
    const expected = bracketsFor(year)
    const incomes = expected
      .slice(0, -1)
      .flatMap(([upper]) => [upper - 1, upper, upper + 1])
      .concat(2000000)
    for (const income of incomes) {
      const [, base, rate, lower] = expected.find(([upper]) => income <= upper)!
      const expectedAnnualTax = base + rate * (income - lower)
      expect(forIncome(p, income, 40).basePaye * 12, `annual income ${income}`).toBeCloseTo(expectedAnnualTax, 5)
    }
  })

  it.each([
    [181899, 32741.82],
    [181900, 32742],
    [181901, 32742.26],
    [200000, 37448],
    [284099, 59313.74],
    [284100, 59314],
    [284101, 59314.31],
  ])('2016 uses the correct second bracket (%d)', (annualIncome, expectedAnnualTax) => {
    expect(forIncome(yearOf(2016), annualIncome, 40).basePaye * 12).toBeCloseTo(expectedAnnualTax, 5)
  })

  it.each([
    [2023, 91250, 141250, 157900],
    [2024, 95750, 148217, 165689],
    [2025, 95750, 148217, 165689],
    [2026, 95750, 148217, 165689],
    [2027, 99000, 153250, 171300],
  ])('%d applies age thresholds and cumulative rebates', (year, pt, st, tt) => {
    const p = yearOf(year)
    for (const [age, threshold] of [
      [64, pt],
      [65, st],
      [74, st],
      [75, tt],
    ] as const) {
      const above = forIncome(p, threshold + 1, age)
      expect(forIncome(p, threshold - 1, age).paye, `age ${age}, below`).toBe(0)
      expect(forIncome(p, threshold, age).paye, `age ${age}, at`).toBe(0)
      expect(above.paye, `age ${age}, above`).toBeGreaterThan(0)
      expect(above.primaryRebate * 12).toBeCloseTo(p.primaryRebate, 5)
      expect(above.secondaryRebate * 12).toBeCloseTo(age >= 65 ? p.secondaryRebate : 0, 5)
      expect(above.tertiaryRebate * 12).toBeCloseTo(age >= 75 ? p.tertiaryRebate : 0, 5)
    }
  })

  it.each([
    [2022, 332, 224],
    [2023, 347, 234],
    [2024, 364, 246],
    [2025, 364, 246],
    [2026, 364, 246],
    [2027, 376, 254],
  ])('%d applies the documented medical credits to each member', (year, firstTwo, additional) => {
    const p = yearOf(year)
    expect(p.medicalSchemeTaxpayerRebate).toBe(firstTwo)
    expect(p.medicalSchemeFirstDependentRebate).toBe(firstTwo)
    expect(p.medicalSchemeOtherDependentRebate).toBe(additional)

    for (let members = 0; members <= 4; members++) {
      const result = calculate(
        p,
        { monthlySalaryExcludingBenefits: 50000, numberOfDependents: members, age: 40, payrollMonth: 3 },
        'salary',
      )
      const expectedCredit = Math.min(members, 2) * firstTwo + Math.max(0, members - 2) * additional
      expect(result.medicalAidTaxCredit, `${members} members`).toBe(expectedCredit)
      expect(result.paye, `${members} members`).toBeCloseTo(result.payeLessRebate - expectedCredit, 5)
    }
  })

  it.each([
    [2016, 65, 5000, 270],
    [2017, 65, 5000, 1665.286],
    [2027, 64, 5000, 376],
    [2027, 65, 1128, 376],
    [2027, 65, 5000, 1665.376],
    [2027, 75, 5000, 1665.376],
  ])(
    '%d: age %d with a contribution of %d gets the additional medical credit',
    (year, age, contribution, expectedCredit) => {
      const result = calculate(
        yearOf(year),
        { monthlySalaryExcludingBenefits: 50000, age, medicalAid: contribution, numberOfDependents: 1 },
        'salary',
      )
      expect(result.medicalAidTaxCredit).toBeCloseTo(expectedCredit, 5)
      expect(result.paye).toBeCloseTo(Math.max(0, result.payeLessRebate - expectedCredit), 5)
    },
  )

  it('the additional medical credit cannot make PAYE negative', () => {
    const result = calculate(
      yearOf(2027),
      { monthlySalaryExcludingBenefits: 10000, age: 65, medicalAid: 5000, numberOfDependents: 1 },
      'salary',
    )
    expect(result.paye).toBe(0)
  })

  it.each([
    [2024, 135632 / 12],
    [2025, 135632 / 12],
    [2026, 135632 / 12],
    [2027, 132907 / 12],
  ])('monthly PAYE reflects the selected year (%d)', (year, expectedPaye) => {
    expect(forIncome(yearOf(year), 600000, 40).paye).toBeCloseTo(expectedPaye, 5)
  })

  it.each([2025, 2026, 2027])('inverse calculations use the selected year (%d)', (year) => {
    const p = yearOf(year)
    const direct = forIncome(p, 600000, 40)
    const fromPayout = calculate(p, { age: 40, monthlyPayout: direct.payout }, 'payout')
    const fromCost = calculate(p, { age: 40, totalCostToCompany: direct.totalCostToCompany }, 'cost')
    expect(Math.abs(fromPayout.basicSalary - direct.basicSalary)).toBeLessThanOrEqual(0.01)
    expect(Math.abs(fromPayout.paye - direct.paye)).toBeLessThanOrEqual(0.01)
    expect(Math.abs(fromCost.basicSalary - direct.basicSalary)).toBeLessThanOrEqual(0.01)
    expect(Math.abs(fromCost.paye - direct.paye)).toBeLessThanOrEqual(0.01)
  })

  it('unchanged years have independent bracket tables', () => {
    const years = [yearOf(2024), yearOf(2025), yearOf(2026)]
    for (let i = 0; i < years.length; i++) {
      for (let j = i + 1; j < years.length; j++) {
        expect(years[i]!.brackets).not.toBe(years[j]!.brackets)
        expect(years[i]!.brackets[0]).not.toBe(years[j]!.brackets[0])
      }
    }
  })
})

describe('tax year selection', () => {
  it('labels a tax year by the calendar year in which it ends', () => {
    expect(taxYearForDate(new Date(2026, 1, 28))).toBe(2026)
    expect(taxYearForDate(new Date(2026, 2, 1))).toBe(2027)
    expect(taxYearForDate(new Date(2026, 11, 29))).toBe(2027)
  })

  it('starts on the current tax year when it is supported', () => {
    expect(defaultTaxYear(new Date(2026, 11, 29))).toBe(2027)
    expect(defaultTaxYear(new Date(2023, 5, 1))).toBe(2024)
  })

  it('falls back to the latest supported year', () => {
    expect(LATEST_YEAR).toBe(2027)
    expect(defaultTaxYear(new Date(2031, 5, 1))).toBe(LATEST_YEAR)
    expect(defaultTaxYear(new Date(2010, 5, 1))).toBe(LATEST_YEAR)
  })
})

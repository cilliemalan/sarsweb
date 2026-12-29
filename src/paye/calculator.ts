// PAYE and UIF calculation, ported from the SarsThing Windows application.
// Everything is a monthly figure unless named otherwise.

import { UIF_CAP_BEFORE_JUNE_2021, type TaxYear } from './taxYears'

export type CalculationType = 'salary' | 'payout' | 'cost'

export interface EmployeeDetails {
  /** Monthly cash salary, excluding employer-paid medical aid. Used when specifying salary. */
  monthlySalaryExcludingBenefits?: number
  /** Monthly amount paid out to the employee. Used when specifying payout. */
  monthlyPayout?: number
  /** Salary + bonus + medical aid + employer UIF. Used when specifying total cost to company. */
  totalCostToCompany?: number
  /** Monthly medical scheme contribution paid by the employer. */
  medicalAid?: number
  /** Medical scheme members, including the taxpayer. */
  numberOfDependents?: number
  /** Age at the end of the tax year. */
  age: number
  /** Cash bonus paid in this month. */
  bonus?: number
  /** True when the bonus is paid every month, false for a single annual payment. */
  bonusIsRecurring?: boolean
  /** Payroll month, 1 to 12. Required for the 2022 tax year. */
  payrollMonth?: number
}

export interface CalculationResults {
  basicSalary: number
  bonus: number
  bonusPaye: number
  medical: number
  medicalAidTaxCredit: number
  basePaye: number
  primaryRebate: number
  secondaryRebate: number
  tertiaryRebate: number
  totalRebate: number
  payeLessRebate: number
  employeeUif: number
  employerUif: number
  totalUif: number
  earnings: number
  paye: number
  deductions: number
  payout: number
  taxes: number
  totalCostToCompany: number
}

/** The inputs are invalid for the requested calculation. */
export class InvalidInputError extends Error {
  override name = 'InvalidInputError'
}

/** The inputs are valid but no single salary satisfies them. */
export class NoSolutionError extends Error {
  override name = 'NoSolutionError'
}

interface Employee {
  salary: number
  medicalAid: number
  dependents: number
  age: number
  bonus: number
  bonusIsRecurring: boolean
  payrollMonth: number | undefined
}

export function calculate(
  parameters: TaxYear,
  employee: EmployeeDetails,
  calculationType: CalculationType,
): CalculationResults {
  const bonus = employee.bonus ?? 0
  const month = employee.payrollMonth
  if (bonus < 0) throw new InvalidInputError('The bonus is invalid.')
  if ((month !== undefined && (month < 1 || month > 12)) || (parameters.year === 2022 && month === undefined)) {
    throw new InvalidInputError('A valid payroll month is required for the 2022 tax year.')
  }

  const base: Employee = {
    salary: employee.monthlySalaryExcludingBenefits ?? 0,
    medicalAid: employee.medicalAid ?? 0,
    dependents: employee.numberOfDependents ?? 0,
    age: employee.age,
    bonus,
    bonusIsRecurring: employee.bonusIsRecurring ?? false,
    payrollMonth: month,
  }

  switch (calculationType) {
    case 'salary':
      return calculateFromSalary(parameters, base)
    case 'payout':
      return calculateFromPayout(parameters, base, employee.monthlyPayout ?? 0)
    case 'cost':
      return calculateFromCost(parameters, base, employee.totalCostToCompany ?? 0)
  }
}

function validateCommon(employee: Employee): void {
  if (employee.medicalAid < 0) throw new InvalidInputError('The medical aid amount is invalid.')
  if (employee.dependents < 0) throw new InvalidInputError('The number of dependents is invalid.')
  if (employee.dependents <= 0 && employee.medicalAid > 0) {
    throw new InvalidInputError('Cannot have medical aid without dependents.')
  }
  if (employee.age < 0) throw new InvalidInputError('The age is invalid.')
}

function calculateFromSalary(parameters: TaxYear, employee: Employee): CalculationResults {
  if (employee.salary === 0) throw new InvalidInputError('The salary needs to be specified.')
  if (employee.salary < 0) throw new InvalidInputError('The salary is invalid.')
  validateCommon(employee)

  const yearlySalary = employee.salary * 12
  const yearlyUifRemuneration = yearlySalary + (employee.medicalAid + employee.bonus) * 12
  const effectiveYearlySalary =
    yearlySalary + employee.medicalAid * 12 + (employee.bonusIsRecurring ? employee.bonus * 12 : 0)

  const yearlyPaye = grossPaye(parameters, effectiveYearlySalary)

  let primaryRebate = 0
  let secondaryRebate = 0
  let tertiaryRebate = 0
  let noTaxes = false

  if (employee.age < parameters.secondaryRebateAge) {
    if (effectiveYearlySalary > parameters.primaryThreshold) {
      primaryRebate = parameters.primaryRebate
    } else {
      noTaxes = true
    }
  } else if (employee.age < parameters.tertiaryRebateAge) {
    if (effectiveYearlySalary > parameters.secondaryThreshold) {
      primaryRebate = parameters.primaryRebate
      secondaryRebate = parameters.secondaryRebate
    } else {
      noTaxes = true
    }
  } else {
    if (effectiveYearlySalary > parameters.tertiaryThreshold) {
      primaryRebate = parameters.primaryRebate
      secondaryRebate = parameters.secondaryRebate
      tertiaryRebate = parameters.tertiaryRebate
    } else {
      noTaxes = true
    }
  }

  const medicalRebate = annualMedicalCredit(parameters, employee)

  // A one-off bonus is taxed as the difference between the annual tax with and
  // without it, after any rebates and credits the salary alone did not use up.
  let bonusPaye = 0
  if (!employee.bonusIsRecurring && employee.bonus > 0) {
    const eligibleRebates = annualRebates(parameters, employee) + medicalRebate
    const taxWithoutBonus = Math.max(0, yearlyPaye - eligibleRebates)
    const taxWithBonus = Math.max(
      0,
      grossPaye(parameters, effectiveYearlySalary + employee.bonus) - eligibleRebates,
    )
    bonusPaye = Math.max(0, taxWithBonus - taxWithoutBonus)
  }

  const cap = uifCap(parameters, employee)
  return withTotals({
    basicSalary: yearlySalary / 12,
    basePaye: noTaxes ? 0 : yearlyPaye / 12,
    primaryRebate: noTaxes ? 0 : primaryRebate / 12,
    secondaryRebate: noTaxes ? 0 : secondaryRebate / 12,
    tertiaryRebate: noTaxes ? 0 : tertiaryRebate / 12,
    medicalAidTaxCredit: noTaxes ? 0 : medicalRebate / 12,
    medical: employee.medicalAid,
    employeeUif: uif(yearlyUifRemuneration, parameters.employeeUif, cap),
    employerUif: uif(yearlyUifRemuneration, parameters.employerUif, cap),
    bonus: employee.bonus,
    bonusPaye,
  })
}

type BaseResults = Pick<
  CalculationResults,
  | 'basicSalary'
  | 'basePaye'
  | 'primaryRebate'
  | 'secondaryRebate'
  | 'tertiaryRebate'
  | 'medicalAidTaxCredit'
  | 'medical'
  | 'employeeUif'
  | 'employerUif'
  | 'bonus'
  | 'bonusPaye'
>

function withTotals(r: BaseResults): CalculationResults {
  const totalRebate = r.primaryRebate + r.secondaryRebate + r.tertiaryRebate
  const payeLessRebate = Math.max(0, r.basePaye - totalRebate)
  const paye = Math.max(0, payeLessRebate - r.medicalAidTaxCredit) + r.bonusPaye
  const deductions = paye + r.employeeUif
  const payout = r.basicSalary + r.bonus - deductions
  const taxes = paye + r.employeeUif + r.employerUif
  return {
    ...r,
    totalRebate,
    payeLessRebate,
    totalUif: r.employeeUif + r.employerUif,
    earnings: r.basicSalary + r.bonus + r.medical,
    paye,
    deductions,
    payout,
    taxes,
    totalCostToCompany: taxes + payout + r.medical,
  }
}

function annualMedicalCredit(parameters: TaxYear, employee: Employee): number {
  let monthlyCredit = 0
  const dependents = employee.dependents
  if (dependents > 0) monthlyCredit += parameters.medicalSchemeTaxpayerRebate
  if (dependents > 1) monthlyCredit += parameters.medicalSchemeFirstDependentRebate
  if (dependents > 2) monthlyCredit += (dependents - 2) * parameters.medicalSchemeOtherDependentRebate

  let annualCredit = monthlyCredit * 12
  // From 2017, employees aged 65 or older also get a credit on contributions
  // exceeding three times the basic credit.
  if (parameters.year >= 2017 && employee.age >= parameters.secondaryRebateAge) {
    annualCredit += Math.max(0, employee.medicalAid * 12 - 3 * annualCredit) * 0.333
  }
  return annualCredit
}

function annualRebates(parameters: TaxYear, employee: Employee): number {
  return (
    parameters.primaryRebate +
    (employee.age >= parameters.secondaryRebateAge ? parameters.secondaryRebate : 0) +
    (employee.age >= parameters.tertiaryRebateAge ? parameters.tertiaryRebate : 0)
  )
}

function uifCap(parameters: TaxYear, employee: Employee): number {
  const month = employee.payrollMonth
  return parameters.year === 2022 && month !== undefined && month >= 3 && month <= 5
    ? UIF_CAP_BEFORE_JUNE_2021
    : parameters.uifCap
}

function grossPaye(parameters: TaxYear, annualIncome: number): number {
  const bracket =
    parameters.brackets.find((b) => b.division > annualIncome) ??
    parameters.brackets[parameters.brackets.length - 1]!
  return bracket.rate * (annualIncome - bracket.subtraction) + bracket.appendage
}

function uif(yearlyRemuneration: number, percentage: number, cap: number): number {
  let salary = yearlyRemuneration / 12
  if (salary > cap) salary = cap
  return salary * percentage
}

function calculateFromPayout(parameters: TaxYear, employee: Employee, payout: number): CalculationResults {
  if (payout === 0) throw new InvalidInputError('The payout needs to be specified.')
  validateCommon(employee)

  const difference = (salary: number) => calculateFromSalary(parameters, { ...employee, salary }).payout - payout

  const salary =
    employee.bonus > 0 && !employee.bonusIsRecurring
      ? findUnambiguousPayoutRoot(parameters, employee, difference)
      : findRoot(difference)
  return calculateFromSalary(parameters, { ...employee, salary })
}

function calculateFromCost(parameters: TaxYear, employee: Employee, cost: number): CalculationResults {
  if (cost === 0) throw new InvalidInputError('The total cost to company needs to be specified.')
  validateCommon(employee)

  const salary = findRoot(
    (s) => calculateFromSalary(parameters, { ...employee, salary: s }).totalCostToCompany - cost,
  )
  return calculateFromSalary(parameters, { ...employee, salary })
}

const MINIMUM_SALARY = 1
const MAXIMUM_SALARY = 1000000
const TOLERANCE = 1e-5

/**
 * With a one-off bonus the payout is not monotonic in the salary near a bracket
 * boundary, so more than one salary can produce the same payout. Search each
 * piecewise-linear segment separately and refuse if there is more than one root.
 */
function findUnambiguousPayoutRoot(
  parameters: TaxYear,
  employee: Employee,
  difference: (salary: number) => number,
): number {
  const boundaries = [MINIMUM_SALARY, MAXIMUM_SALARY]

  const addSalary = (salary: number) => {
    if (salary > MINIMUM_SALARY && salary < MAXIMUM_SALARY) boundaries.push(salary)
  }
  const addAnnualIncome = (annualIncome: number) => {
    addSalary(annualIncome / 12 - employee.medicalAid)
    addSalary((annualIncome - employee.bonus) / 12 - employee.medicalAid)
  }

  for (const bracket of parameters.brackets) {
    if (Number.isFinite(bracket.division)) addAnnualIncome(bracket.division)
  }

  const threshold =
    employee.age >= parameters.tertiaryRebateAge
      ? parameters.tertiaryThreshold
      : employee.age >= parameters.secondaryRebateAge
        ? parameters.secondaryThreshold
        : parameters.primaryThreshold
  addAnnualIncome(threshold)
  addSalary(uifCap(parameters, employee) - employee.medicalAid - employee.bonus)

  // The income at which the annual tax first exceeds the rebates and credits.
  const credits = annualRebates(parameters, employee) + annualMedicalCredit(parameters, employee)
  for (const bracket of parameters.brackets) {
    const income = bracket.subtraction + (credits - bracket.appendage) / bracket.rate
    if (income >= bracket.subtraction && income <= bracket.division) {
      addAnnualIncome(income)
      break
    }
  }

  const ordered = [...new Set(boundaries)].sort((a, b) => a - b)
  const roots: number[] = []
  const addRoot = (salary: number) => {
    if (!roots.some((root) => Math.abs(root - salary) < 0.001)) roots.push(salary)
  }

  for (let i = 0; i < ordered.length - 1; i++) {
    let left = ordered[i]!
    let right = ordered[i + 1]!
    let leftValue = difference(left)
    const rightValue = difference(right)
    if (Math.abs(leftValue) < TOLERANCE) addRoot(left)
    if (Math.abs(rightValue) < TOLERANCE) addRoot(right)
    if (leftValue * rightValue >= 0) continue

    for (let iteration = 0; iteration < 100; iteration++) {
      const middle = (left + right) / 2
      const middleValue = difference(middle)
      if (Math.abs(middleValue) < TOLERANCE) {
        addRoot(middle)
        break
      }
      if (leftValue < 0 === middleValue < 0) {
        left = middle
        leftValue = middleValue
      } else {
        right = middle
      }
    }
  }

  if (roots.length > 1) {
    throw new NoSolutionError(
      'The payout and one-off bonus correspond to multiple salaries; specify the salary or total cost to company instead.',
    )
  }
  if (roots.length === 0) throw new NoSolutionError('Could not find a salary for the specified payout.')
  return roots[0]!
}

/** Bisection over monthly salaries between R1 and R1 000 000. */
function findRoot(fn: (salary: number) => number): number {
  let a = MINIMUM_SALARY
  let b = MAXIMUM_SALARY
  const close = (value: number) => value === 0 || (value > 0 && value < TOLERANCE) || (value < 0 && value > -TOLERANCE)

  for (let n = 0; n <= 1000; n++) {
    const c = (a + b) / 2

    const resultC = fn(c)
    if (close(resultC)) return c

    const resultA = fn(a)
    if (close(resultA)) return a

    if ((resultA > 0 && resultC > 0) || (resultA < 0 && resultC < 0)) a = c
    else b = c
  }

  throw new NoSolutionError('Could not find a salary between R1 and R1 000 000 that gives this amount.')
}

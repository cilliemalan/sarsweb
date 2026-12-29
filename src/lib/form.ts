// The state of the form, how it turns into a calculation, and how it is kept
// in the URL. No React in here.

import { calculate, type CalculationResults, type CalculationType } from '../paye/calculator'
import { defaultTaxYear, getTaxYear } from '../paye/taxYears'
import { formatPlain, parseAmount, parseWhole } from './format'

export interface FormState {
  /** Which of the three amounts the user specifies. */
  mode: CalculationType
  /** The text of the specified amount. */
  amount: string
  /** When true, the salary figure includes employer-paid medical aid. */
  benefitsIncluded: boolean
  medicalAid: string
  dependents: string
  age: string
  bonus: string
  bonusRecurring: boolean
  year: number
  /** Payroll month, 1 to 12. Only affects the 2022 tax year. */
  month: number
}

export type Field = 'amount' | 'medicalAid' | 'dependents' | 'age' | 'bonus'

export interface Evaluation {
  result?: CalculationResults
  /** Messages for individual fields. */
  fieldErrors: Partial<Record<Field, string>>
  /** A message when the calculation itself fails. */
  error?: string
  /** Number of medical scheme members used in the calculation. */
  dependents: number
  /** Medical aid was entered but ignored because there are no dependents. */
  medicalAidIgnored: boolean
  /** The three linked amounts as they should appear in their inputs. */
  amounts: Record<CalculationType, string>
}

export function defaultState(now: Date): FormState {
  return {
    mode: 'cost',
    amount: '',
    benefitsIncluded: true,
    medicalAid: '0',
    dependents: '0',
    age: '18',
    bonus: '0',
    bonusRecurring: false,
    year: defaultTaxYear(now),
    month: now.getMonth() + 1,
  }
}

const AMOUNT_NAMES: Record<CalculationType, string> = {
  salary: 'salary',
  payout: 'payout',
  cost: 'total cost to company',
}

export function evaluate(state: FormState): Evaluation {
  const fieldErrors: Evaluation['fieldErrors'] = {}
  const amounts: Evaluation['amounts'] = { salary: '', payout: '', cost: '' }
  amounts[state.mode] = state.amount

  const age = parseWhole(state.age)
  if (age === undefined) fieldErrors.age = 'Enter the age as a whole number.'
  else if (age < 16) fieldErrors.age = 'The age must be 16 or older.'

  const amountEmpty = state.amount.trim() === ''
  const amount = parseAmount(state.amount)
  if (!amountEmpty && (amount === undefined || amount < 0)) {
    fieldErrors.amount = `Enter the ${AMOUNT_NAMES[state.mode]} as a positive amount.`
  }

  let medicalAid = parseAmount(state.medicalAid)
  if (medicalAid === undefined || medicalAid < 0) fieldErrors.medicalAid = 'Enter medical aid as an amount, or 0.'

  const dependents = parseWhole(state.dependents)
  if (dependents === undefined || dependents < 0) {
    fieldErrors.dependents = 'Enter the number of dependents as a whole number.'
  }

  const bonus = parseAmount(state.bonus)
  if (bonus === undefined || bonus < 0) fieldErrors.bonus = 'Enter the bonus as an amount, or 0.'

  // Without scheme members there is no medical aid to account for.
  const medicalAidIgnored = dependents === 0 && (medicalAid ?? 0) > 0
  if (dependents === 0) medicalAid = 0

  const evaluation: Evaluation = {
    fieldErrors,
    dependents: dependents ?? 0,
    medicalAidIgnored,
    amounts,
  }

  if (Object.keys(fieldErrors).length > 0 || amountEmpty) return evaluation
  const parameters = getTaxYear(state.year)
  if (!parameters) return { ...evaluation, error: `Tax year ${state.year} is not supported.` }

  try {
    let salary = state.mode === 'salary' ? amount! : 0
    if (state.benefitsIncluded) salary -= medicalAid!

    const result = calculate(
      parameters,
      {
        age: age!,
        monthlySalaryExcludingBenefits: salary,
        monthlyPayout: state.mode === 'payout' ? amount! : 0,
        totalCostToCompany: state.mode === 'cost' ? amount! : 0,
        numberOfDependents: dependents!,
        medicalAid: medicalAid!,
        bonus: bonus!,
        bonusIsRecurring: state.bonusRecurring,
        payrollMonth: state.month,
      },
      state.mode,
    )

    const shownSalary = result.basicSalary + (state.benefitsIncluded ? result.medical : 0)
    if (state.mode !== 'salary') amounts.salary = formatPlain(shownSalary)
    if (state.mode !== 'payout') amounts.payout = formatPlain(result.payout)
    if (state.mode !== 'cost') amounts.cost = formatPlain(result.totalCostToCompany)
    return { ...evaluation, result }
  } catch (e) {
    return { ...evaluation, error: e instanceof Error ? e.message : 'The calculation failed.' }
  }
}

// --- URL state -------------------------------------------------------------

const MODES: CalculationType[] = ['salary', 'payout', 'cost']

/** Reads the form from a query string, falling back to defaults for anything missing or invalid. */
export function stateFromSearch(search: string, now: Date): FormState {
  const params = new URLSearchParams(search)
  const state = defaultState(now)

  const mode = params.get('mode') as CalculationType | null
  if (mode && MODES.includes(mode)) state.mode = mode

  const text = (key: string, current: string) => (params.has(key) ? params.get(key)!.slice(0, 20) : current)
  state.amount = text('amount', state.amount)
  state.medicalAid = text('medical', state.medicalAid)
  state.dependents = text('dependents', state.dependents)
  state.age = text('age', state.age)
  state.bonus = text('bonus', state.bonus)

  const flag = (key: string, current: boolean) => (params.has(key) ? params.get(key) === '1' : current)
  state.benefitsIncluded = flag('benefits', state.benefitsIncluded)
  state.bonusRecurring = flag('recurring', state.bonusRecurring)

  const year = Number(params.get('year'))
  if (getTaxYear(year)) state.year = year
  const month = Number(params.get('month'))
  if (Number.isInteger(month) && month >= 1 && month <= 12) state.month = month

  return state
}

/** The query string for a form, leaving out anything still at its default. */
export function searchFromState(state: FormState, now: Date): string {
  const defaults = defaultState(now)
  const params = new URLSearchParams()

  if (state.mode !== defaults.mode) params.set('mode', state.mode)
  if (state.amount.trim() !== '') params.set('amount', state.amount.trim())
  // A link with an amount always names its tax year, so it means the same thing next year.
  if (state.year !== defaults.year || state.amount.trim() !== '') params.set('year', String(state.year))
  if (state.year === 2022) params.set('month', String(state.month))
  if (state.age !== defaults.age) params.set('age', state.age)
  if (state.medicalAid !== defaults.medicalAid) params.set('medical', state.medicalAid)
  if (state.dependents !== defaults.dependents) params.set('dependents', state.dependents)
  if (state.bonus !== defaults.bonus) params.set('bonus', state.bonus)
  if (state.bonusRecurring !== defaults.bonusRecurring) params.set('recurring', state.bonusRecurring ? '1' : '0')
  if (state.benefitsIncluded !== defaults.benefitsIncluded) {
    params.set('benefits', state.benefitsIncluded ? '1' : '0')
  }

  const query = params.toString()
  return query ? `?${query}` : ''
}

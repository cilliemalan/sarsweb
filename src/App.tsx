import { useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import { Help } from './components/Help'
import { Results } from './components/Results'
import { parseAmount, parseWhole } from './lib/format'
import { evaluate, searchFromState, stateFromSearch, type FormState } from './lib/form'
import type { CalculationType } from './paye/calculator'
import { ALL_YEARS, taxYearPeriod } from './paye/taxYears'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const AMOUNTS: { mode: CalculationType; label: string; hint: string }[] = [
  {
    mode: 'cost',
    label: 'Total cost to company',
    hint: 'Everything the company pays: salary + bonus + medical aid + employer UIF. Excludes SDL.',
  },
  { mode: 'salary', label: 'Monthly salary', hint: 'Gross salary before PAYE and UIF.' },
  { mode: 'payout', label: 'Monthly payout', hint: 'What lands in the employee’s bank account.' },
]

export function App() {
  const [now] = useState(() => new Date())
  const [state, setState] = useState<FormState>(() => stateFromSearch(window.location.search, now))
  const evaluation = useMemo(() => evaluate(state), [state])
  const [copied, setCopied] = useState(false)

  // Keep the inputs in the address bar so a calculation can be bookmarked or shared.
  useEffect(() => {
    const url = window.location.pathname + searchFromState(state, now) + window.location.hash
    window.history.replaceState(null, '', url)
    setCopied(false)
  }, [state, now])

  const update = (patch: Partial<FormState>) => setState((s) => ({ ...s, ...patch }))

  const selectMode = (mode: CalculationType) => {
    if (mode === state.mode) return
    // The newly specified field starts from the value it was showing.
    update({ mode, amount: evaluation.amounts[mode] })
  }

  // Medical aid needs at least one scheme member: the taxpayer.
  const setMedicalAid = (medicalAid: string) => {
    const needsMember = (parseAmount(medicalAid) ?? 0) > 0 && parseWhole(state.dependents) === 0
    update(needsMember ? { medicalAid, dependents: '1' } : { medicalAid })
  }
  const fixDependents = () => {
    if ((parseAmount(state.medicalAid) ?? 0) > 0 && parseWhole(state.dependents) === 0) update({ dependents: '1' })
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const { fieldErrors } = evaluation
  const message =
    evaluation.error ??
    (Object.keys(fieldErrors).length > 0
      ? 'Fix the highlighted fields to see the breakdown.'
      : evaluation.result
        ? undefined
        : 'Enter an amount to see the breakdown.')

  return (
    <div className="page">
      <header className="masthead">
        <h1>SARS PAYE Calculator</h1>
        <p>
          South African PAYE and UIF for one month’s pay. Start from the salary, or work backwards from the payout or
          from the total cost to company.
        </p>
      </header>

      <main className="layout">
        <form className="card inputs" onSubmit={(e) => e.preventDefault()} noValidate>
          <fieldset className="amounts">
            <legend>Which amount do you know?</legend>
            {AMOUNTS.map(({ mode, label, hint }) => {
              const active = state.mode === mode
              return (
                <div key={mode} className={active ? 'amount amount-active' : 'amount'}>
                  <label className="amount-choice">
                    <input type="radio" name="mode" checked={active} onChange={() => selectMode(mode)} />
                    <span>{label}</span>
                  </label>
                  <Money
                    label={`${label} amount`}
                    value={active ? state.amount : evaluation.amounts[mode]}
                    readOnly={!active}
                    invalid={active && !!fieldErrors.amount}
                    autoFocus={active}
                    onChange={(amount) => update({ amount })}
                    onActivate={() => selectMode(mode)}
                  />
                  <p className="hint">{hint}</p>
                  {mode === 'salary' && (
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={state.benefitsIncluded}
                        onChange={(e) => update({ benefitsIncluded: e.target.checked })}
                      />
                      <span>This number includes benefits (medical aid)</span>
                    </label>
                  )}
                  {active && fieldErrors.amount && <p className="error">{fieldErrors.amount}</p>}
                </div>
              )
            })}
          </fieldset>

          <div className="grid">
            <Labelled label="Tax year" hint={taxYearPeriod(state.year)}>
              {(id) => (
                <select id={id} value={state.year} onChange={(e) => update({ year: Number(e.target.value) })}>
                  {ALL_YEARS.map((y) => (
                    <option key={y.year} value={y.year}>
                      {y.year}
                    </option>
                  ))}
                </select>
              )}
            </Labelled>

            {state.year === 2022 && (
              <Labelled label="Payroll month" hint="The UIF ceiling changed on 1 June 2021, during this tax year.">
                {(id) => (
                  <select id={id} value={state.month} onChange={(e) => update({ month: Number(e.target.value) })}>
                    {MONTHS.map((name, i) => (
                      <option key={name} value={i + 1}>
                        {name}
                      </option>
                    ))}
                  </select>
                )}
              </Labelled>
            )}

            <Labelled label="Age at tax year end" error={fieldErrors.age}>
              {(id) => (
                <input
                  id={id}
                  inputMode="numeric"
                  value={state.age}
                  aria-invalid={!!fieldErrors.age}
                  onChange={(e) => update({ age: e.target.value })}
                />
              )}
            </Labelled>

            <Labelled
              label="Medical aid"
              hint={
                evaluation.medicalAidIgnored
                  ? 'Ignored: medical aid needs at least one dependent.'
                  : 'Monthly amount paid by the employer.'
              }
              error={fieldErrors.medicalAid}
            >
              {(id) => (
                <Money
                  id={id}
                  value={state.medicalAid}
                  invalid={!!fieldErrors.medicalAid}
                  onChange={setMedicalAid}
                />
              )}
            </Labelled>

            <Labelled
              label="Number of dependents"
              hint="Medical scheme members, including the taxpayer."
              error={fieldErrors.dependents}
            >
              {(id) => (
                <input
                  id={id}
                  inputMode="numeric"
                  value={state.dependents}
                  aria-invalid={!!fieldErrors.dependents}
                  onChange={(e) => update({ dependents: e.target.value })}
                  onBlur={fixDependents}
                />
              )}
            </Labelled>

            <Labelled label="Bonus this month" error={fieldErrors.bonus}>
              {(id) => (
                <>
                  <Money
                    id={id}
                    value={state.bonus}
                    invalid={!!fieldErrors.bonus}
                    onChange={(bonus) => update({ bonus })}
                  />
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={state.bonusRecurring}
                      onChange={(e) => update({ bonusRecurring: e.target.checked })}
                    />
                    <span>Paid every month</span>
                  </label>
                </>
              )}
            </Labelled>
          </div>

          <div className="share">
            <button type="button" onClick={copyLink}>
              {copied ? 'Link copied' : 'Copy link to this calculation'}
            </button>
            <p className="hint">The link contains the figures you entered. Nothing is sent to a server.</p>
          </div>
        </form>

        <Results
          result={evaluation.result}
          dependents={evaluation.dependents}
          bonusRecurring={state.bonusRecurring}
          message={message}
        />
      </main>

      <Help />

      <footer className="footer">
        <p>
          Not affiliated with the South African Revenue Service. This is a calculation aid, not tax advice; check the
          figures against the official SARS tables before you rely on them.
        </p>
      </footer>
    </div>
  )
}

function Labelled(props: {
  label: string
  hint?: string
  error?: string
  children: (id: string) => ReactNode
}) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      {props.children(id)}
      {props.error ? <p className="error">{props.error}</p> : props.hint && <p className="hint">{props.hint}</p>}
    </div>
  )
}

function Money(props: {
  id?: string
  label?: string
  value: string
  readOnly?: boolean
  invalid?: boolean
  autoFocus?: boolean
  onChange: (value: string) => void
  onActivate?: () => void
}) {
  const { readOnly } = props
  return (
    <div className={readOnly ? 'money money-readonly' : 'money'} onClick={readOnly ? props.onActivate : undefined}>
      <span aria-hidden="true">R</span>
      <input
        id={props.id}
        aria-label={props.label}
        inputMode="decimal"
        autoComplete="off"
        placeholder={readOnly ? '–' : '0.00'}
        value={props.value}
        readOnly={readOnly}
        tabIndex={readOnly ? -1 : undefined}
        aria-invalid={props.invalid || undefined}
        autoFocus={props.autoFocus}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </div>
  )
}

import type { CalculationResults } from '../paye/calculator'
import { formatRand } from '../lib/format'

interface Props {
  result: CalculationResults | undefined
  dependents: number
  bonusRecurring: boolean
  message: string | undefined
}

function Row(props: { label: string; value: number | undefined; note?: string; total?: boolean; minus?: boolean }) {
  const { label, value, note, total, minus } = props
  const shown = value === undefined ? '–' : formatRand(minus ? -value : value)
  return (
    <div className={total ? 'row row-total' : 'row'}>
      <dt>
        {label}
        {note && <span className="row-note"> {note}</span>}
      </dt>
      <dd>{shown}</dd>
    </div>
  )
}

export function Results({ result: r, dependents, bonusRecurring, message }: Props) {
  const hasBonus = !!r && r.bonus > 0
  return (
    <section className="card results" aria-label="Payslip breakdown" aria-live="polite">
      <header className="headline">
        <div>
          <p className="headline-label">Payout to employee</p>
          <p className="headline-value" data-testid="payout">
            {r ? formatRand(r.payout) : '–'}
          </p>
        </div>
        <p className="headline-sub">per month</p>
      </header>

      {message && <p className="results-message">{message}</p>}

      <h3>Earnings</h3>
      <dl>
        <Row label="Basic salary" value={r?.basicSalary} />
        {hasBonus && <Row label="Bonus" value={r?.bonus} note={bonusRecurring ? '(monthly)' : '(one-off)'} />}
        {(!r || r.medical > 0) && <Row label="Medical aid" value={r?.medical} note="(paid by employer)" />}
        <Row label="Earnings" value={r?.earnings} total />
      </dl>

      <h3>PAYE</h3>
      <dl>
        <Row label="Base PAYE" value={r?.basePaye} />
        <Row label="Primary rebate" value={r?.primaryRebate} minus />
        {!!r && r.secondaryRebate !== 0 && <Row label="Secondary rebate" value={r.secondaryRebate} minus />}
        {!!r && r.tertiaryRebate !== 0 && <Row label="Tertiary rebate" value={r.tertiaryRebate} minus />}
        <Row label="PAYE less rebates" value={r?.payeLessRebate} />
        <Row
          label="Medical aid tax credit"
          value={r?.medicalAidTaxCredit}
          note={r ? `(${dependents} ${dependents === 1 ? 'member' : 'members'})` : undefined}
          minus
        />
        {hasBonus && !bonusRecurring && <Row label="One-off bonus PAYE" value={r?.bonusPaye} />}
        <Row label="Total PAYE" value={r?.paye} total />
      </dl>

      <h3>Deductions</h3>
      <dl>
        <Row label="PAYE" value={r?.paye} />
        <Row label="Employee UIF" value={r?.employeeUif} />
        <Row label="Total deductions" value={r?.deductions} total minus />
        <Row label="Payout" value={r?.payout} total />
      </dl>

      <h3>Cost to the company</h3>
      <dl>
        <Row label="Earnings" value={r?.earnings} />
        <Row label="Employer UIF" value={r?.employerUif} />
        <Row label="Total cost to company" value={r?.totalCostToCompany} total />
      </dl>

      <h3>For the EMP201 return</h3>
      <dl>
        <Row label="Total PAYE" value={r?.paye} />
        <Row label="Total UIF" value={r?.totalUif} note="(employee + employer)" />
        <Row label="Total taxes" value={r?.taxes} total />
      </dl>
    </section>
  )
}

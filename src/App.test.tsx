import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from './App'

const rand = (text: string) => text.replace(/ /g, '\u00a0')
const payslipRow = (label: string) =>
  within(screen.getByRole('region', { name: 'Payslip breakdown' })).getByText(label).parentElement!.textContent

beforeEach(() => window.history.replaceState(null, '', '/'))
afterEach(cleanup)

describe('App', () => {
  it('calculates as you type and fills in the other two amounts', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.selectOptions(screen.getByLabelText('Tax year'), '2027')
    await user.click(screen.getByRole('radio', { name: 'Monthly salary' }))
    await user.type(screen.getByLabelText('Monthly salary amount'), '20000')

    expect(screen.getByTestId('payout').textContent).toBe(rand('R 17 707.88'))
    expect(screen.getByLabelText<HTMLInputElement>('Total cost to company amount').value).toBe('20177.12')
    expect(screen.getByLabelText<HTMLInputElement>('Monthly payout amount').value).toBe('17707.88')
    expect(window.location.search).toBe('?mode=salary&amount=20000&year=2027')
  })

  it('switching the specified amount keeps the figures', async () => {
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/?mode=salary&amount=20000&year=2027')
    render(<App />)
    await user.click(screen.getByRole('radio', { name: 'Total cost to company' }))

    const cost = screen.getByLabelText<HTMLInputElement>('Total cost to company amount')
    expect(cost.readOnly).toBe(false)
    expect(cost.value).toBe('20177.12')
    expect(screen.getByLabelText<HTMLInputElement>('Monthly salary amount').value).toBe('20000.00')
    expect(screen.getByTestId('payout').textContent).toBe(rand('R 17 707.88'))
  })

  it('shows the payroll month only for 2022', async () => {
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/?mode=salary&amount=16000&year=2027')
    render(<App />)
    expect(screen.queryByLabelText('Payroll month')).toBeNull()

    await user.selectOptions(screen.getByLabelText('Tax year'), '2022')
    await user.selectOptions(screen.getByLabelText('Payroll month'), 'May')
    expect(payslipRow('Employee UIF')).toContain(rand('R 148.72'))
    await user.selectOptions(screen.getByLabelText('Payroll month'), 'June')
    expect(payslipRow('Employee UIF')).toContain(rand('R 160.00'))
  })

  it('entering medical aid sets the dependents to one', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.clear(screen.getByLabelText('Medical aid'))
    await user.type(screen.getByLabelText('Medical aid'), '2000')
    expect(screen.getByLabelText<HTMLInputElement>('Number of dependents').value).toBe('1')
  })

  it('puts a validation message under the field it belongs to', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.clear(screen.getByLabelText('Age at tax year end'))
    await user.type(screen.getByLabelText('Age at tax year end'), '12')
    expect(screen.getByText('The age must be 16 or older.')).toBeTruthy()
  })
})

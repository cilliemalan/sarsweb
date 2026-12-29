export function Help() {
  return (
    <section className="help" aria-label="Help">
      <details>
        <summary>Explanation of the fields</summary>
        <dl>
          <dt>Basic salary</dt>
          <dd>The gross monthly salary, excluding benefits.</dd>
          <dt>Bonus</dt>
          <dd>
            The cash bonus paid in this month. It is treated as a single annual payment unless you tick “Paid every
            month”.
          </dd>
          <dt>Earnings</dt>
          <dd>Total remuneration: basic salary, bonus and benefits. Tax is calculated from this amount.</dd>
          <dt>Medical aid</dt>
          <dd>
            The monthly amount the employer pays towards the employee’s medical scheme. Employees aged 65 or older
            may get an additional tax credit based on this amount.
          </dd>
          <dt>Number of dependents</dt>
          <dd>Medical scheme members, including the main member. Each member earns a tax credit.</dd>
          <dt>Base PAYE</dt>
          <dd>Pay As You Earn: income tax before rebates.</dd>
          <dt>One-off bonus PAYE</dt>
          <dd>The extra tax on an annual bonus, after applying any unused annual rebates and credits.</dd>
          <dt>Primary, secondary and tertiary rebate</dt>
          <dd>
            Amounts subtracted from tax by age: primary for everyone, secondary from 65, tertiary from 75. Each has a
            matching income threshold below which no tax is paid. The rebate makes tax start at zero just above the
            threshold, instead of jumping when income rises by one cent.
          </dd>
          <dt>PAYE less rebates</dt>
          <dd>Income tax after rebates.</dd>
          <dt>Medical aid tax credit</dt>
          <dd>
            The basic scheme credit per member and, from the 2017 tax year, the additional credit on employer-paid
            contributions for employees aged 65 or older.
          </dd>
          <dt>Employee UIF</dt>
          <dd>
            The Unemployment Insurance Fund contribution deducted from the employee: 1% of basic salary, bonus and
            employer-paid medical aid, up to the UIF ceiling.
          </dd>
          <dt>Employer UIF</dt>
          <dd>The same contribution again, paid by the employer on top of the salary.</dd>
          <dt>Total deductions</dt>
          <dd>PAYE plus employee UIF.</dd>
          <dt>Payout</dt>
          <dd>Cash salary plus bonus, less PAYE and employee UIF.</dd>
          <dt>Total cost to company</dt>
          <dd>
            Everything the company pays for the employee: basic salary, bonus, employer-paid medical aid and employer
            UIF. This is wider than the “cost to company” package figure many payslips use, which leaves out employer
            UIF. It does not include the Skills Development Levy.
          </dd>
          <dt>Total PAYE, UIF and taxes</dt>
          <dd>The amounts that go on the SARS EMP201 return, summed over all employees.</dd>
        </dl>
      </details>

      <details>
        <summary>Notes about the calculation</summary>
        <ul>
          <li>
            A tax year is named for the year in which it ends: 2027 runs from 1 March 2026 to 28 February 2027.
          </li>
          <li>
            Only gross remuneration is used to calculate PAYE. Allowances, retirement fund contributions and other
            special categories are not handled.
          </li>
          <li>
            Employer-paid medical aid is taxed as a fringe benefit. Expenses and contributions paid outside payroll
            may need to be claimed on assessment and are not calculated here.
          </li>
          <li>
            If the employer does not know about something, such as medical aid the employee pays privately, the tax
            withheld will differ from the tax due and the difference is settled when the employee files a return.
          </li>
          <li>
            For a one-off bonus the calculation assumes a full year of unchanged salary and medical contributions and
            no other bonuses. Actual payroll withholding can differ when pay changes during the year.
          </li>
          <li>
            Near a tax bracket, a one-off bonus can make more than one salary give the same payout. The calculator
            then refuses to guess; specify the salary or total cost to company instead.
          </li>
          <li>
            Working backwards from a payout or a total cost to company searches salaries between R1 and R1 000 000 a
            month.
          </li>
          <li>
            The UIF ceiling rose from R14 872 to R17 712 a month on 1 June 2021, during the 2022 tax year, which is
            why that year asks for the payroll month.
          </li>
        </ul>
      </details>
    </section>
  )
}

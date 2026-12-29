# SARS PAYE Calculator

A single-page web app that calculates South African PAYE and UIF for one month's pay. It works forwards from a
salary, and backwards from a payout or from a total cost to company.

It is a port of the [SarsThing](https://github.com/cilliemalan/sars) Windows application and gives the same figures.
Not affiliated with the South African Revenue Service; this is a calculation aid, not tax advice.

## What it does

- Three linked amounts: monthly salary, monthly payout and total cost to company. Pick the one you know and the other
  two are solved as you type.
- Tax years 2016 to 2027. A tax year is named for the year in which it ends: 2027 runs from 1 March 2026 to
  28 February 2027.
- Age-based rebates and thresholds, medical scheme tax credits, employee and employer UIF with the ceiling, and
  one-off or monthly bonuses.
- The inputs live in the URL, so a calculation can be bookmarked or shared. Nothing is sent to a server and nothing
  is stored in the browser.

**Total cost to company** here means everything the company pays for the employee: basic salary, bonus,
employer-paid medical aid and employer UIF. That is wider than the "cost to company" package figure in common use,
which leaves out employer UIF. It does not include the Skills Development Levy.

## Develop

Requires [Bun](https://bun.sh).

```sh
bun install
bun run dev        # development server
bun run test       # unit and component tests
bun run build      # type-check and build into dist/
bun run preview    # serve the built site
```

## Layout

- `src/paye/taxYears.ts`: tax tables for each year, as data.
- `src/paye/calculator.ts`: the calculation and the two reverse solvers, as pure functions.
- `src/lib/form.ts`: form state, validation and the URL query string.
- `src/App.tsx`, `src/components/`: the interface.
- `docs/paye.md`: the SARS figures the recent tax tables were taken from.

The tests in `src/paye/*.test.ts` are ported from the Windows application's test suite and pin the figures.

## Adding a tax year

Add a table to `src/paye/taxYears.ts`, append it to `ALL_YEARS`, record the source figures in `docs/paye.md`, and
add the year to the cases in `src/paye/taxYear.test.ts`. The year selector and the default year follow `ALL_YEARS`.

## Deploy

The build uses relative asset paths, so `dist/` can be served from any URL or subpath on any static host.
`.github/workflows/deploy.yml` tests, builds and publishes to GitHub Pages on every push to `main`.

## Licence

MIT. See `LICENSE`.

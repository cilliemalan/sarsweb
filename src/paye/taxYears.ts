// Tax tables per South African tax year. A tax year is labelled by the calendar
// year in which it ends: 2027 runs from 1 March 2026 to 28 February 2027.
// Sources: docs/paye.md (SARS rates of tax for individuals, medical tax credit rates).

export interface Bracket {
  /** Upper bound of annual income for this bracket. */
  division: number
  /** Tax on income up to the lower bound. */
  appendage: number
  /** Marginal rate on income above the lower bound. */
  rate: number
  /** Lower bound of annual income for this bracket. */
  subtraction: number
}

export interface TaxYear {
  year: number
  brackets: Bracket[]
  primaryRebate: number
  secondaryRebate: number
  tertiaryRebate: number
  secondaryRebateAge: number
  tertiaryRebateAge: number
  primaryThreshold: number
  secondaryThreshold: number
  tertiaryThreshold: number
  /** Monthly medical scheme fees tax credit for the taxpayer. */
  medicalSchemeTaxpayerRebate: number
  /** Monthly credit for the first dependant. */
  medicalSchemeFirstDependentRebate: number
  /** Monthly credit for each further dependant. */
  medicalSchemeOtherDependentRebate: number
  employerUif: number
  employeeUif: number
  /** Monthly remuneration ceiling for UIF contributions. */
  uifCap: number
}

/** UIF ceiling before 1 June 2021. */
export const UIF_CAP_BEFORE_JUNE_2021 = 14872
/** UIF ceiling from 1 June 2021. */
export const UIF_CAP_FROM_JUNE_2021 = 17712

type Row = [division: number, appendage: number, rate: number, subtraction: number]

const brackets = (rows: Row[]): Bracket[] =>
  rows.map(([division, appendage, rate, subtraction]) => ({ division, appendage, rate, subtraction }))

const common = {
  secondaryRebateAge: 65,
  tertiaryRebateAge: 75,
  employerUif: 0.01,
  employeeUif: 0.01,
}

const year2016 = (): TaxYear => ({
  ...common,
  year: 2016,
  brackets: brackets([
    [181900, 0, 0.18, 0],
    [284100, 32742, 0.26, 181900],
    [393200, 59314, 0.31, 284100],
    [550100, 93135, 0.36, 393200],
    [701300, 149619, 0.39, 550100],
    [Infinity, 208587, 0.41, 701300],
  ]),
  primaryRebate: 13257,
  primaryThreshold: 73650,
  secondaryRebate: 7407,
  secondaryThreshold: 114800,
  tertiaryRebate: 2466,
  tertiaryThreshold: 128500,
  medicalSchemeTaxpayerRebate: 270,
  medicalSchemeFirstDependentRebate: 270,
  medicalSchemeOtherDependentRebate: 181,
  uifCap: UIF_CAP_BEFORE_JUNE_2021,
})

const year2017 = (): TaxYear => ({
  ...common,
  year: 2017,
  brackets: brackets([
    [188000, 0, 0.18, 0],
    [293600, 33840, 0.26, 188000],
    [406400, 61296, 0.31, 293600],
    [550100, 96264, 0.36, 406400],
    [701300, 147996, 0.39, 550100],
    [Infinity, 206964, 0.41, 701300],
  ]),
  primaryRebate: 13500,
  primaryThreshold: 75000,
  secondaryRebate: 7407,
  secondaryThreshold: 116150,
  tertiaryRebate: 2466,
  tertiaryThreshold: 129850,
  medicalSchemeTaxpayerRebate: 286,
  medicalSchemeFirstDependentRebate: 286,
  medicalSchemeOtherDependentRebate: 192,
  uifCap: UIF_CAP_BEFORE_JUNE_2021,
})

const year2018 = (): TaxYear => ({
  ...common,
  year: 2018,
  brackets: brackets([
    [189880, 0, 0.18, 0],
    [296540, 34178, 0.26, 189880],
    [410460, 61910, 0.31, 296540],
    [555600, 97225, 0.36, 410460],
    [708310, 149475, 0.39, 555600],
    [1500000, 209032, 0.41, 708310],
    [Infinity, 533625, 0.45, 1500000],
  ]),
  primaryRebate: 13635,
  primaryThreshold: 75750,
  secondaryRebate: 7479,
  secondaryThreshold: 117300,
  tertiaryRebate: 2493,
  tertiaryThreshold: 131150,
  medicalSchemeTaxpayerRebate: 303,
  medicalSchemeFirstDependentRebate: 303,
  medicalSchemeOtherDependentRebate: 204,
  uifCap: UIF_CAP_BEFORE_JUNE_2021,
})

const year2019 = (): TaxYear => ({
  ...common,
  year: 2019,
  brackets: brackets([
    [195850, 0, 0.18, 0],
    [305850, 35253, 0.26, 195850],
    [423300, 63853, 0.31, 305850],
    [555600, 100263, 0.36, 423300],
    [708310, 147891, 0.39, 555600],
    [1500000, 207448, 0.41, 708310],
    [Infinity, 532041, 0.45, 1500000],
  ]),
  primaryRebate: 14067,
  primaryThreshold: 78150,
  secondaryRebate: 7713,
  secondaryThreshold: 121000,
  tertiaryRebate: 2574,
  tertiaryThreshold: 135300,
  medicalSchemeTaxpayerRebate: 310,
  medicalSchemeFirstDependentRebate: 310,
  medicalSchemeOtherDependentRebate: 209,
  uifCap: UIF_CAP_BEFORE_JUNE_2021,
})

// 2020 kept the 2019 brackets and medical credits; only rebates and thresholds changed.
const year2020 = (): TaxYear => ({
  ...year2019(),
  year: 2020,
  primaryRebate: 14220,
  primaryThreshold: 79000,
  secondaryRebate: 7794,
  secondaryThreshold: 122300,
  tertiaryRebate: 2601,
  tertiaryThreshold: 136750,
})

const year2021 = (): TaxYear => ({
  ...common,
  year: 2021,
  brackets: brackets([
    [205900, 0, 0.18, 0],
    [321600, 37062, 0.26, 205900],
    [445100, 67144, 0.31, 321600],
    [584200, 105429, 0.36, 445100],
    [744800, 155505, 0.39, 584200],
    [1577300, 218139, 0.41, 744800],
    [Infinity, 559464, 0.45, 1577300],
  ]),
  primaryRebate: 14958,
  primaryThreshold: 83100,
  secondaryRebate: 8199,
  secondaryThreshold: 128650,
  tertiaryRebate: 2736,
  tertiaryThreshold: 143850,
  medicalSchemeTaxpayerRebate: 319,
  medicalSchemeFirstDependentRebate: 319,
  medicalSchemeOtherDependentRebate: 215,
  uifCap: UIF_CAP_BEFORE_JUNE_2021,
})

// The UIF ceiling changed on 1 June 2021, during this tax year. The calculator
// uses the earlier ceiling for payroll months March to May.
const year2022 = (): TaxYear => ({
  ...common,
  year: 2022,
  brackets: brackets([
    [216200, 0, 0.18, 0],
    [337800, 38916, 0.26, 216200],
    [467500, 70532, 0.31, 337800],
    [613600, 110739, 0.36, 467500],
    [782200, 163335, 0.39, 613600],
    [1656600, 229089, 0.41, 782200],
    [Infinity, 587593, 0.45, 1656600],
  ]),
  primaryRebate: 15714,
  primaryThreshold: 87300,
  secondaryRebate: 8613,
  secondaryThreshold: 135150,
  tertiaryRebate: 2871,
  tertiaryThreshold: 151100,
  medicalSchemeTaxpayerRebate: 332,
  medicalSchemeFirstDependentRebate: 332,
  medicalSchemeOtherDependentRebate: 224,
  uifCap: UIF_CAP_FROM_JUNE_2021,
})

const year2023 = (): TaxYear => ({
  ...common,
  year: 2023,
  brackets: brackets([
    [226000, 0, 0.18, 0],
    [353100, 40680, 0.26, 226000],
    [488700, 73726, 0.31, 353100],
    [641400, 115762, 0.36, 488700],
    [817600, 170734, 0.39, 641400],
    [1731600, 239452, 0.41, 817600],
    [Infinity, 614192, 0.45, 1731600],
  ]),
  primaryRebate: 16425,
  primaryThreshold: 91250,
  secondaryRebate: 9000,
  secondaryThreshold: 141250,
  tertiaryRebate: 2997,
  tertiaryThreshold: 157900,
  medicalSchemeTaxpayerRebate: 347,
  medicalSchemeFirstDependentRebate: 347,
  medicalSchemeOtherDependentRebate: 234,
  uifCap: UIF_CAP_FROM_JUNE_2021,
})

const year2024 = (): TaxYear => ({
  ...common,
  year: 2024,
  brackets: brackets([
    [237100, 0, 0.18, 0],
    [370500, 42678, 0.26, 237100],
    [512800, 77362, 0.31, 370500],
    [673000, 121475, 0.36, 512800],
    [857900, 179147, 0.39, 673000],
    [1817000, 251258, 0.41, 857900],
    [Infinity, 644489, 0.45, 1817000],
  ]),
  primaryRebate: 17235,
  primaryThreshold: 95750,
  secondaryRebate: 9444,
  secondaryThreshold: 148217,
  tertiaryRebate: 3145,
  tertiaryThreshold: 165689,
  medicalSchemeTaxpayerRebate: 364,
  medicalSchemeFirstDependentRebate: 364,
  medicalSchemeOtherDependentRebate: 246,
  uifCap: UIF_CAP_FROM_JUNE_2021,
})

// The income tax table was unchanged from 2024 through 2026. Each call builds
// an independent table.
const year2025 = (): TaxYear => ({ ...year2024(), year: 2025 })
const year2026 = (): TaxYear => ({ ...year2024(), year: 2026 })

const year2027 = (): TaxYear => ({
  ...year2024(),
  year: 2027,
  brackets: brackets([
    [245100, 0, 0.18, 0],
    [383100, 44118, 0.26, 245100],
    [530200, 79998, 0.31, 383100],
    [695800, 125599, 0.36, 530200],
    [887000, 185215, 0.39, 695800],
    [1878600, 259783, 0.41, 887000],
    [Infinity, 666339, 0.45, 1878600],
  ]),
  primaryRebate: 17820,
  secondaryRebate: 9765,
  tertiaryRebate: 3249,
  primaryThreshold: 99000,
  secondaryThreshold: 153250,
  tertiaryThreshold: 171300,
  medicalSchemeTaxpayerRebate: 376,
  medicalSchemeFirstDependentRebate: 376,
  medicalSchemeOtherDependentRebate: 254,
})

/** Every supported tax year, oldest first. */
export const ALL_YEARS: readonly TaxYear[] = [
  year2016(),
  year2017(),
  year2018(),
  year2019(),
  year2020(),
  year2021(),
  year2022(),
  year2023(),
  year2024(),
  year2025(),
  year2026(),
  year2027(),
]

export const LATEST_YEAR: number = Math.max(...ALL_YEARS.map((y) => y.year))

export function getTaxYear(year: number): TaxYear | undefined {
  return ALL_YEARS.find((y) => y.year === year)
}

/** The tax year a date falls in: 1 March to the end of February, labelled by the ending year. */
export function taxYearForDate(date: Date): number {
  return date.getMonth() + 1 < 3 ? date.getFullYear() : date.getFullYear() + 1
}

/** The year selected on startup: the current tax year, or the latest supported one. */
export function defaultTaxYear(date: Date): number {
  const current = taxYearForDate(date)
  return getTaxYear(current) ? current : LATEST_YEAR
}

/** "1 March 2026 – 28 February 2027" for 2027. */
export function taxYearPeriod(year: number): string {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  return `1 March ${year - 1} – ${leap ? 29 : 28} February ${year}`
}

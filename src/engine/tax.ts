import {
  DegreeLevel,
  Gender,
  MaritalStatus,
  MonthlySalaryInput,
  MonthlySalaryResult,
  TaxBreakdownItem,
} from '../types';

export const MONTHLY_POINT_VALUE = 242;
export const ANNUAL_POINT_VALUE = 2904;
export const MAS_YASAF_THRESHOLD = 721560;

export const monthlyTaxBrackets = [
  { upTo: 7010, rate: 0.1 },
  { upTo: 10060, rate: 0.14 },
  { upTo: 16150, rate: 0.2 },
  { upTo: 21240, rate: 0.31 },
  { upTo: 43370, rate: 0.35 },
  { upTo: 55890, rate: 0.47 },
  { upTo: Number.POSITIVE_INFINITY, rate: 0.5 },
];

export const annualTaxBrackets = [
  { upTo: 84120, rate: 0.1 },
  { upTo: 120720, rate: 0.14 },
  { upTo: 193800, rate: 0.2 },
  { upTo: 254880, rate: 0.31 },
  { upTo: 520440, rate: 0.35 },
  { upTo: 670680, rate: 0.47 },
  { upTo: Number.POSITIVE_INFINITY, rate: 0.5 },
];

/**
 * Bounds a value to the provided range.
 */
export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * Applies progressive tax brackets and returns both total tax and segment detail.
 */
export const calculateProgressiveTax = (
  amount: number,
  brackets: Array<{ upTo: number; rate: number }>,
): { tax: number; breakdown: TaxBreakdownItem[] } => {
  let previous = 0;
  let tax = 0;
  const breakdown = brackets.map((bracket) => {
    const taxable = Math.max(0, Math.min(amount, bracket.upTo) - previous);
    const segmentTax = taxable * bracket.rate;
    previous = bracket.upTo;
    tax += segmentTax;
    return { ...bracket, taxable, tax: segmentTax };
  });

  return { tax, breakdown };
};

/**
 * Computes monthly or annual Israeli tax credit points value.
 */
export const calculateCreditPoints = ({
  gender,
  children,
  maritalStatus,
  degree,
  annual = false,
}: {
  gender: Gender;
  children: number;
  maritalStatus: MaritalStatus;
  degree?: DegreeLevel;
  annual?: boolean;
}) => {
  const base = gender === 'female' ? 2.75 : 2.25;
  const childPoints = children * (gender === 'female' ? 2.5 : 2);
  const singleParent = maritalStatus === 'single-parent' ? 1 : 0;
  const degreePoints = degree === 'master' ? 1.5 : degree === 'bachelor' ? 1 : 0;
  const points = base + childPoints + singleParent + degreePoints;

  return {
    points,
    value: points * (annual ? ANNUAL_POINT_VALUE : MONTHLY_POINT_VALUE),
  };
};

/**
 * Computes employee Bituach Leumi contribution for salary income.
 */
export const calculateBituachLeumi = (salary: number) => {
  const low = Math.min(salary, 7522) * 0.004;
  const high = Math.max(0, Math.min(salary, 47465) - 7522) * 0.07;
  return low + high;
};

/**
 * Computes employee health insurance contribution for salary income.
 */
export const calculateHealth = (salary: number) => {
  const low = Math.min(salary, 7522) * 0.031;
  const high = Math.max(0, salary - 7522) * 0.05;
  return low + high;
};

/**
 * Pure salary calculator used by the UI and higher-level scenario engines.
 */
export const calculateMonthlySalaryEngine = (
  input: MonthlySalaryInput,
): MonthlySalaryResult => {
  const { gross, pensionRate, gender, children, maritalStatus, degree } = input;
  const pensionDeduction = gross * clamp(pensionRate, 0, 0.07);
  const taxableIncome = Math.max(0, gross - pensionDeduction);
  const incomeTaxRaw = calculateProgressiveTax(taxableIncome, monthlyTaxBrackets);
  const credits = calculateCreditPoints({ gender, children, maritalStatus, degree });
  const incomeTax = Math.max(0, incomeTaxRaw.tax - credits.value);
  const bituachLeumi = calculateBituachLeumi(gross);
  const health = calculateHealth(gross);
  const net = gross - incomeTax - bituachLeumi - health - pensionDeduction;
  const totalTax = incomeTax + bituachLeumi + health + pensionDeduction;
  const marginalIncomeRate =
    monthlyTaxBrackets.find((bracket) => gross <= bracket.upTo)?.rate ?? 0.5;
  const marginalCombined =
    marginalIncomeRate + (gross <= 7522 ? 0.035 : gross <= 47465 ? 0.12 : 0.05);

  return {
    gross,
    taxableIncome,
    pensionDeduction,
    incomeTax,
    incomeTaxRaw: incomeTaxRaw.tax,
    incomeBreakdown: incomeTaxRaw.breakdown,
    creditValue: credits.value,
    creditPoints: credits.points,
    bituachLeumi,
    health,
    net,
    totalTax,
    effectiveRate: gross > 0 ? totalTax / gross : 0,
    marginalCombined,
  };
};

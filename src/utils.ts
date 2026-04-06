import { DegreeLevel, EnhancedRsuInput, FullFinancialSummaryInput, Gender, MaritalStatus, MonthlySalaryInput } from './types';
import {
  ANNUAL_POINT_VALUE as TAX_ANNUAL_POINT_VALUE,
  MAS_YASAF_THRESHOLD as TAX_MAS_YASAF_THRESHOLD,
  MONTHLY_POINT_VALUE as TAX_MONTHLY_POINT_VALUE,
  annualTaxBrackets as annualTaxBracketsEngine,
  calculateBituachLeumi as calculateBituachLeumiEngine,
  calculateCreditPoints as calculateCreditPointsEngine,
  calculateHealth as calculateHealthEngine,
  calculateMonthlySalaryEngine,
  calculateProgressiveTax as calculateProgressiveTaxEngine,
  clamp as clampEngine,
  monthlyTaxBrackets as monthlyTaxBracketsEngine,
} from './engine/tax';
import {
  compareScenarios as compareScenariosEngine,
  generateInsights as generateInsightsEngine,
  getFullFinancialSummary as getFullFinancialSummaryEngine,
  getKpiSummary as getKpiSummaryEngine,
  getNarrativeSummary as getNarrativeSummaryEngine,
  getTaxDistribution as getTaxDistributionEngine,
} from './engine/summary';
import {
  calculateEnhancedRsuResult,
  calculateLegacyRsuComparison,
} from './engine/rsu';
import {
  validateMonthlySalaryInput,
  validateRsuInput,
} from './engine/validation';

export const MONTHLY_POINT_VALUE = TAX_MONTHLY_POINT_VALUE;
export const ANNUAL_POINT_VALUE = TAX_ANNUAL_POINT_VALUE;
export const MAS_YASAF_THRESHOLD = TAX_MAS_YASAF_THRESHOLD;

export const monthlyTaxBrackets = monthlyTaxBracketsEngine;

export const annualTaxBrackets = annualTaxBracketsEngine;

export const currency = (value: number) =>
  new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

export const compactCurrency = (value: number) =>
  new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number.isFinite(value) ? value : 0);

export const percent = (value: number, digits = 1) =>
  `${(Number.isFinite(value) ? value * 100 : 0).toFixed(digits)}%`;

export const clamp = clampEngine;

export const calculateProgressiveTax = calculateProgressiveTaxEngine;

export const calculateCreditPoints = calculateCreditPointsEngine;

export const calculateBituachLeumi = calculateBituachLeumiEngine;

export const calculateHealth = calculateHealthEngine;

export const calculateMonthlySalary = ({
  gross,
  pensionRate,
  gender,
  children,
  maritalStatus,
  degree,
}: {
  gross: number;
  pensionRate: number;
  gender: Gender;
  children: number;
  maritalStatus: MaritalStatus;
  degree: DegreeLevel;
}) =>
  calculateMonthlySalaryEngine({
    gross,
    pensionRate,
    gender,
    children,
    maritalStatus,
    degree,
  });

export const calculateAnnualRefund = ({
  monthlyGross,
  monthsWorked,
  taxWithheld,
  pensionWithheld,
  gender,
  children,
  maritalStatus,
  degree,
}: {
  monthlyGross: number;
  monthsWorked: number;
  taxWithheld: number;
  pensionWithheld: number;
  gender: Gender;
  children: number;
  maritalStatus: MaritalStatus;
  degree: DegreeLevel;
}) => {
  const annualIncome = monthlyGross * monthsWorked;
  const deductiblePension = Math.min(pensionWithheld, annualIncome * 0.07);
  const taxableIncome = Math.max(0, annualIncome - deductiblePension);
  const raw = calculateProgressiveTax(taxableIncome, annualTaxBrackets);
  const credits = calculateCreditPoints({
    gender,
    children,
    maritalStatus,
    degree,
    annual: true,
  });
  const annualTaxLiability = Math.max(0, raw.tax - credits.value);
  const refund = taxWithheld - annualTaxLiability;

  return {
    annualIncome,
    taxableIncome,
    deductiblePension,
    annualTaxLiability,
    taxWithheld,
    refund,
    credits,
    rawBreakdown: raw.breakdown,
  };
};

export const calculateRsuTax = ({
  rsuGain,
  monthlySalary,
  monthsHeld,
  gender,
}: {
  rsuGain: number;
  monthlySalary: number;
  monthsHeld: number;
  gender: Gender;
}) =>
  calculateLegacyRsuComparison({
    rsuGain,
    monthlySalary,
    monthsHeld,
    gender,
  });

export const calculatePensionPayout = ({
  accumulation,
  annualReturn,
  retirementAge,
  lifeExpectancy,
  inflation,
}: {
  accumulation: number;
  annualReturn: number;
  retirementAge: number;
  lifeExpectancy: number;
  inflation: number;
}) => {
  const years = Math.max(1, lifeExpectancy - retirementAge);
  const months = years * 12;
  const realAnnual = annualReturn - inflation;
  const realMonthly = realAnnual / 12;
  const nominalMonthly = annualReturn / 12;
  const payoutReal =
    realMonthly === 0
      ? accumulation / months
      : (accumulation * realMonthly) / (1 - (1 + realMonthly) ** -months);
  const payoutNominal =
    nominalMonthly === 0
      ? accumulation / months
      : (accumulation * nominalMonthly) / (1 - (1 + nominalMonthly) ** -months);

  const projection = Array.from({ length: years + 1 }, (_, index) => {
    const age = retirementAge + index;
    const remaining = Math.max(0, accumulation * (1 + realAnnual) ** index - payoutReal * 12 * index);
    return { age, balance: remaining };
  });

  const laterRetirement = calculatePensionPayoutLater(accumulation, annualReturn, retirementAge + 5, lifeExpectancy, inflation);

  return {
    years,
    months,
    realAnnual,
    payoutReal,
    payoutNominal,
    projection,
    laterRetirement,
    runsOut: projection[projection.length - 1]?.balance <= 0,
  };
};

const calculatePensionPayoutLater = (
  accumulation: number,
  annualReturn: number,
  retirementAge: number,
  lifeExpectancy: number,
  inflation: number,
) => {
  const grownBalance = accumulation * (1 + annualReturn) ** 5;
  const years = Math.max(1, lifeExpectancy - retirementAge);
  const months = years * 12;
  const realMonthly = (annualReturn - inflation) / 12;
  return realMonthly === 0
    ? grownBalance / months
    : (grownBalance * realMonthly) / (1 - (1 + realMonthly) ** -months);
};

export const projectPensionAccumulation = ({
  currentBalance,
  currentAge,
  retirementAge,
  monthlyContribution,
  sp500Return,
  dollarChange,
  salaryIncrease,
  inflation,
}: {
  currentBalance: number;
  currentAge: number;
  retirementAge: number;
  monthlyContribution: number;
  sp500Return: number;
  dollarChange: number;
  salaryIncrease: number;
  inflation: number;
}) => {
  const years = Math.max(1, retirementAge - currentAge);
  const effectiveReturn = (1 + sp500Return) * (1 + dollarChange) - 1;

  const runScenario = (annualReturn: number) => {
    let balance = currentBalance;
    let contribution = monthlyContribution * 12;
    return Array.from({ length: years + 1 }, (_, index) => {
      const age = currentAge + index;
      const realBalance = balance / (1 + inflation) ** index;
      const point = { age, nominal: balance, real: realBalance, contribution };
      balance = (balance + contribution) * (1 + annualReturn);
      contribution *= 1 + salaryIncrease;
      return point;
    });
  };

  const conservative = runScenario(0.05);
  const aggressive = runScenario(effectiveReturn);

  return {
    conservative,
    aggressive,
    contributionBoostValue:
      aggressive[aggressive.length - 1].nominal -
      projectContributionBoost({
        currentBalance,
        currentAge,
        retirementAge,
        monthlyContribution: monthlyContribution + 1000,
        annualReturn: effectiveReturn,
        salaryIncrease,
      }),
  };
};

const projectContributionBoost = ({
  currentBalance,
  currentAge,
  retirementAge,
  monthlyContribution,
  annualReturn,
  salaryIncrease,
}: {
  currentBalance: number;
  currentAge: number;
  retirementAge: number;
  monthlyContribution: number;
  annualReturn: number;
  salaryIncrease: number;
}) => {
  const years = Math.max(1, retirementAge - currentAge);
  let balance = currentBalance;
  let contribution = monthlyContribution * 12;
  for (let index = 0; index < years; index += 1) {
    balance = (balance + contribution) * (1 + annualReturn);
    contribution *= 1 + salaryIncrease;
  }
  return balance;
};

export type SalaryTimelinePoint = {
  age: number;
  salary: number;
};

export const projectPensionFromSalaryTimeline = ({
  currentBalance,
  currentAge,
  retirementAge,
  salaryPoints,
  employeeContributionRate,
  employerContributionRate,
  severanceRate,
  sp500Return,
  conservativeReturn,
  dollarChange,
  inflation,
  annualFee,
  loadingFee,
}: {
  currentBalance: number;
  currentAge: number;
  retirementAge: number;
  salaryPoints: SalaryTimelinePoint[];
  employeeContributionRate: number;
  employerContributionRate: number;
  severanceRate: number;
  sp500Return: number;
  conservativeReturn: number;
  dollarChange: number;
  inflation: number;
  annualFee: number;
  loadingFee: number;
}) => {
  const normalizedPoints = [...salaryPoints]
    .sort((a, b) => a.age - b.age)
    .filter((point, index, array) => index === 0 || point.age !== array[index - 1].age);
  const effectiveSp500Return = (1 + sp500Return) * (1 + dollarChange) - 1;
  const totalContributionRate = employeeContributionRate + employerContributionRate + severanceRate;
  const salaryByAge = Array.from(
    { length: Math.max(1, retirementAge - currentAge) + 1 },
    (_, index) => {
      const age = currentAge + index;
      const salary = interpolateSalary(age, normalizedPoints);
      return { age, salary };
    },
  );

  const runScenario = (grossReturn: number) => {
    let balance = currentBalance;
    let balanceWithoutFees = currentBalance;
    let feeDrag = 0;
    let totalContributions = 0;
    let employeeContributions = 0;
    let employerContributions = 0;
    let severanceContributions = 0;

    const points = salaryByAge.map(({ age, salary }) => {
      const annualSalary = salary * 12;
      const annualEmployeeContribution = annualSalary * employeeContributionRate;
      const annualEmployerContribution = annualSalary * employerContributionRate;
      const annualSeveranceContribution = annualSalary * severanceRate;
      const annualContributionGross =
        annualEmployeeContribution + annualEmployerContribution + annualSeveranceContribution;
      const loadingFeeCost = annualContributionGross * loadingFee;
      const annualContributionNet = annualContributionGross - loadingFeeCost;
      balanceWithoutFees = (balanceWithoutFees + annualContributionGross) * (1 + grossReturn);
      const beforeReturn = balance + annualContributionNet;
      const balanceAfterReturn = beforeReturn * (1 + grossReturn);
      const managementFeeCost = balanceAfterReturn * annualFee;
      balance = balanceAfterReturn - managementFeeCost;
      feeDrag += loadingFeeCost + managementFeeCost;
      totalContributions += annualContributionGross;
      employeeContributions += annualEmployeeContribution;
      employerContributions += annualEmployerContribution;
      severanceContributions += annualSeveranceContribution;

      return {
        age,
        salary,
        annualSalary,
        annualEmployeeContribution,
        annualEmployerContribution,
        annualSeveranceContribution,
        annualContributionGross,
        annualContributionNet,
        loadingFeeCost,
        managementFeeCost,
        balance,
        balanceWithoutFees,
        realBalance: balance / (1 + inflation) ** Math.max(0, age - currentAge),
      };
    });

    const finalPoint = points[points.length - 1];
    return {
      points,
      totalContributions,
      employeeContributions,
      employerContributions,
      severanceContributions,
      feeDrag,
      finalNominal: finalPoint?.balance ?? currentBalance,
      finalReal: finalPoint?.realBalance ?? currentBalance,
      finalWithoutFees: finalPoint?.balanceWithoutFees ?? currentBalance,
    };
  };

  const conservative = runScenario(conservativeReturn);
  const sp500 = runScenario(effectiveSp500Return);
  const dollarOnlyDrag = projectWithoutDollarChange({
    currentBalance,
    salaryByAge,
    totalContributionRate,
    annualFee,
    loadingFee,
    annualReturn: sp500Return,
  }) - sp500.finalNominal;

  return {
    salaryByAge,
    effectiveSp500Return,
    totalContributionRate,
    conservative,
    sp500,
    dollarOnlyDrag,
  };
};

const interpolateSalary = (age: number, points: SalaryTimelinePoint[]) => {
  if (points.length === 0) return 0;
  if (age <= points[0].age) return points[0].salary;
  if (age >= points[points.length - 1].age) return points[points.length - 1].salary;

  for (let index = 0; index < points.length - 1; index += 1) {
    const left = points[index];
    const right = points[index + 1];
    if (age >= left.age && age <= right.age) {
      const span = right.age - left.age || 1;
      const progress = (age - left.age) / span;
      return left.salary + (right.salary - left.salary) * progress;
    }
  }

  return points[points.length - 1].salary;
};

const projectWithoutDollarChange = ({
  currentBalance,
  salaryByAge,
  totalContributionRate,
  annualFee,
  loadingFee,
  annualReturn,
}: {
  currentBalance: number;
  salaryByAge: Array<{ age: number; salary: number }>;
  totalContributionRate: number;
  annualFee: number;
  loadingFee: number;
  annualReturn: number;
}) => {
  let balance = currentBalance;
  salaryByAge.forEach(({ salary }) => {
    const annualContribution = salary * 12 * totalContributionRate;
    const annualContributionNet = annualContribution * (1 - loadingFee);
    const balanceAfterReturn = (balance + annualContributionNet) * (1 + annualReturn);
    balance = balanceAfterReturn * (1 - annualFee);
  });
  return balance;
};

export const projectFeeImpact = ({
  initialBalance,
  monthlyContribution,
  years,
  grossReturn,
  loadingFee,
  annualFee,
}: {
  initialBalance: number;
  monthlyContribution: number;
  years: number;
  grossReturn: number;
  loadingFee: number;
  annualFee: number;
}) => {
  let withFees = initialBalance;
  let withoutFees = initialBalance;
  let totalFeesPaid = 0;
  const line = Array.from({ length: years + 1 }, (_, index) => {
    const point = { year: index, withFees, withoutFees };
    const grossContribution = monthlyContribution * 12;
    const netContribution = grossContribution * (1 - loadingFee);
    const loadingFeeCost = grossContribution - netContribution;
    withFees = (withFees + netContribution) * (1 + grossReturn - annualFee);
    withoutFees = (withoutFees + grossContribution) * (1 + grossReturn);
    totalFeesPaid += loadingFeeCost + Math.max(0, withoutFees - withFees) * annualFee;
    return point;
  });

  return {
    withFees,
    withoutFees,
    totalFeesPaid: Math.max(0, withoutFees - withFees),
    feeShare: withoutFees > 0 ? Math.max(0, withoutFees - withFees) / withoutFees : 0,
    line,
  };
};

/**
 * Compares two salary scenarios via the shared salary engine.
 */
export const compareScenarios = (
  baseInput: MonthlySalaryInput,
  modifiedInput: MonthlySalaryInput,
) => compareScenariosEngine(baseInput, modifiedInput);

/**
 * Returns a richer RSU summary without changing the legacy comparison function.
 */
export const calculateRsuScenario = (input: EnhancedRsuInput) =>
  calculateEnhancedRsuResult(input);

/**
 * Returns a full salary + RSU financial summary for UI and automation consumers.
 */
export const getFullFinancialSummary = (input: FullFinancialSummaryInput) =>
  getFullFinancialSummaryEngine(input);

/**
 * Generates dynamic insights from a structured financial summary.
 */
export const generateInsights = (result: ReturnType<typeof getFullFinancialSummaryEngine>) =>
  generateInsightsEngine(result);

/**
 * Returns top-line KPI values for dashboard cards.
 */
export const getKpiSummary = (result: ReturnType<typeof getFullFinancialSummaryEngine>) =>
  getKpiSummaryEngine(result);

/**
 * Returns chart-friendly tax and net distribution rows.
 */
export const getTaxDistribution = (result: ReturnType<typeof getFullFinancialSummaryEngine>) =>
  getTaxDistributionEngine(result);

/**
 * Returns a concise narrative explanation for the current result.
 */
export const getNarrativeSummary = (result: ReturnType<typeof getFullFinancialSummaryEngine>) =>
  getNarrativeSummaryEngine(result);

export { validateMonthlySalaryInput, validateRsuInput };

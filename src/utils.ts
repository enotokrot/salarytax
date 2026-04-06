import { DegreeLevel, Gender, MaritalStatus } from './types';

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

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const calculateProgressiveTax = (
  amount: number,
  brackets: Array<{ upTo: number; rate: number }>,
) => {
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
  const degreePoints =
    degree === 'master' ? 1.5 : degree === 'bachelor' ? 1 : 0;
  const points = base + childPoints + singleParent + degreePoints;

  return {
    points,
    value: points * (annual ? ANNUAL_POINT_VALUE : MONTHLY_POINT_VALUE),
  };
};

export const calculateBituachLeumi = (salary: number) => {
  const low = Math.min(salary, 7522) * 0.004;
  const high = Math.max(0, Math.min(salary, 47465) - 7522) * 0.07;
  return low + high;
};

export const calculateHealth = (salary: number) => {
  const low = Math.min(salary, 7522) * 0.031;
  const high = Math.max(0, salary - 7522) * 0.05;
  return low + high;
};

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
}) => {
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
  const marginalCombined = marginalIncomeRate + (gross <= 7522 ? 0.035 : gross <= 47465 ? 0.12 : 0.05);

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
    effectiveRate: totalTax / gross,
    marginalCombined,
  };
};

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
}) => {
  const annualSalary = monthlySalary * 12;
  const salaryTax = calculateProgressiveTax(annualSalary, annualTaxBrackets).tax;
  const extraIncomeTax =
    calculateProgressiveTax(annualSalary + rsuGain, annualTaxBrackets).tax - salaryTax;
  const creditsBase = calculateCreditPoints({
    gender,
    children: 0,
    maritalStatus: 'single',
    annual: true,
  }).value;
  const beforeBase = Math.max(0, extraIncomeTax);
  const beforeMasYasaf = Math.max(0, annualSalary + rsuGain - MAS_YASAF_THRESHOLD) * 0.03;
  const beforeTotal = beforeBase + beforeMasYasaf;

  const capitalTax = rsuGain * 0.25;
  const remainingThreshold = Math.max(0, MAS_YASAF_THRESHOLD - annualSalary);
  const capitalAboveThreshold = Math.max(0, rsuGain - remainingThreshold);
  const afterMasYasaf3 = Math.max(0, annualSalary + rsuGain - MAS_YASAF_THRESHOLD) * 0.03;
  const afterMasYasaf2 = capitalAboveThreshold * 0.02;
  const afterTotal = capitalTax + afterMasYasaf3 + afterMasYasaf2;

  return {
    annualSalary,
    monthsHeld,
    creditsBase,
    before: {
      incomeTax: beforeBase,
      masYasaf3: beforeMasYasaf,
      total: beforeTotal,
      effectiveRate: rsuGain > 0 ? beforeTotal / rsuGain : 0,
    },
    after: {
      capitalTax,
      masYasaf3: afterMasYasaf3,
      masYasaf2: afterMasYasaf2,
      total: afterTotal,
      effectiveRate: rsuGain > 0 ? afterTotal / rsuGain : 0,
    },
    favoredTrack: monthsHeld >= 24 ? 'after' : 'before',
    savingsByWaiting: beforeTotal - afterTotal,
    thresholdGap: MAS_YASAF_THRESHOLD - (annualSalary + rsuGain),
  };
};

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

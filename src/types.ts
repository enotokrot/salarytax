export type Gender = 'male' | 'female';
export type MaritalStatus = 'single' | 'married' | 'single-parent';
export type DegreeLevel = 'none' | 'bachelor' | 'master';
export type RsuTaxTrack = 'capital_gains' | 'ordinary_income';

export type NavItem = {
  id: string;
  label: string;
  shortLabel: string;
  icon: string;
  path: string;
  accent: string;
};

export type ValidationWarning = {
  field: string;
  message: string;
  severity: 'warning';
};

export type MonthlySalaryInput = {
  gross: number;
  pensionRate: number;
  gender: Gender;
  children: number;
  maritalStatus: MaritalStatus;
  degree: DegreeLevel;
};

export type TaxBreakdownItem = {
  upTo: number;
  rate: number;
  taxable: number;
  tax: number;
};

export type MonthlySalaryResult = {
  gross: number;
  taxableIncome: number;
  pensionDeduction: number;
  incomeTax: number;
  incomeTaxRaw: number;
  incomeBreakdown: TaxBreakdownItem[];
  creditValue: number;
  creditPoints: number;
  bituachLeumi: number;
  health: number;
  net: number;
  totalTax: number;
  effectiveRate: number;
  marginalCombined: number;
};

export type SalaryScenarioComparison = {
  deltaNet: number;
  deltaTax: number;
  deltaEffectiveRate: number;
  percentageChange: number;
  base: MonthlySalaryResult;
  modified: MonthlySalaryResult;
};

export type EnhancedRsuInput = {
  rsuGain: number;
  monthlySalary: number;
  monthsHeld: number;
  gender: Gender;
  track?: RsuTaxTrack;
  growthRate?: number;
  monthsUntilSale?: number;
  totalGrantValue?: number;
  vestedFraction?: number;
};

export type EnhancedRsuResult = {
  annualSalary: number;
  track: RsuTaxTrack;
  vestingProgress: number;
  vestedValue: number;
  projectedValue: number;
  taxDue: number;
  netValue: number;
  taxBreakdown: {
    incomeTax: number;
    capitalTax: number;
    masYasaf3: number;
    masYasaf2: number;
  };
};

export type FullFinancialSummaryInput = MonthlySalaryInput & {
  rsu?: EnhancedRsuInput;
};

export type FinancialSummary = {
  monthly: MonthlySalaryResult;
  yearly: {
    gross: number;
    net: number;
    tax: number;
    pension: number;
  };
  effectiveTaxRate: number;
  breakdown: {
    incomeTax: number;
    bituachLeumi: number;
    health: number;
    pension: number;
  };
  rsu: EnhancedRsuResult | null;
  warnings: ValidationWarning[];
};

export type KpiSummaryItem = {
  label: string;
  value: number;
  tone?: 'neutral' | 'positive' | 'negative' | 'warning';
};

export type TaxDistributionItem = {
  label: string;
  value: number;
  category: 'tax' | 'net' | 'pension';
};

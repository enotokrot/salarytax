import { EnhancedRsuInput, EnhancedRsuResult, RsuTaxTrack } from '../types';
import {
  ANNUAL_POINT_VALUE,
  MAS_YASAF_THRESHOLD,
  annualTaxBrackets,
  calculateCreditPoints,
  calculateProgressiveTax,
  clamp,
} from './tax';

/**
 * Keeps the legacy two-track RSU comparison behavior intact.
 */
export const calculateLegacyRsuComparison = ({
  rsuGain,
  monthlySalary,
  monthsHeld,
  gender,
}: {
  rsuGain: number;
  monthlySalary: number;
  monthsHeld: number;
  gender: 'male' | 'female';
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

/**
 * Computes a richer RSU analysis with track selection, vesting progress, and projection.
 */
export const calculateEnhancedRsuResult = (
  input: EnhancedRsuInput,
): EnhancedRsuResult => {
  const {
    rsuGain,
    monthlySalary,
    monthsHeld,
    gender,
    track = monthsHeld >= 24 ? 'capital_gains' : 'ordinary_income',
    growthRate = 0,
    monthsUntilSale = 0,
    totalGrantValue = rsuGain,
    vestedFraction,
  } = input;

  const vestingProgress = clamp(
    vestedFraction ?? monthsHeld / 48,
    0,
    1,
  );
  const vestedValue = totalGrantValue * vestingProgress;
  const projectedValue =
    vestedValue * (1 + growthRate) ** (Math.max(0, monthsUntilSale) / 12);
  const annualSalary = monthlySalary * 12;
  const simulatedGain = rsuGain > 0 ? rsuGain : vestedValue;
  const resolvedTrack: RsuTaxTrack = track;

  if (resolvedTrack === 'ordinary_income') {
    const salaryTax = calculateProgressiveTax(annualSalary, annualTaxBrackets).tax;
    const totalTax = calculateProgressiveTax(annualSalary + simulatedGain, annualTaxBrackets).tax;
    const incomeTax = Math.max(0, totalTax - salaryTax);
    const masYasaf3 = Math.max(0, annualSalary + simulatedGain - MAS_YASAF_THRESHOLD) * 0.03;
    const taxDue = incomeTax + masYasaf3;

    return {
      annualSalary,
      track: resolvedTrack,
      vestingProgress,
      vestedValue,
      projectedValue,
      taxDue,
      netValue: Math.max(0, simulatedGain - taxDue),
      taxBreakdown: {
        incomeTax,
        capitalTax: 0,
        masYasaf3,
        masYasaf2: 0,
      },
    };
  }

  const capitalTax = simulatedGain * 0.25;
  const remainingThreshold = Math.max(0, MAS_YASAF_THRESHOLD - annualSalary);
  const capitalAboveThreshold = Math.max(0, simulatedGain - remainingThreshold);
  const masYasaf3 = Math.max(0, annualSalary + simulatedGain - MAS_YASAF_THRESHOLD) * 0.03;
  const masYasaf2 = capitalAboveThreshold * 0.02;
  const taxDue = capitalTax + masYasaf3 + masYasaf2;

  return {
    annualSalary,
    track: resolvedTrack,
    vestingProgress,
    vestedValue,
    projectedValue,
    taxDue,
    netValue: Math.max(0, simulatedGain - taxDue),
    taxBreakdown: {
      incomeTax: 0,
      capitalTax,
      masYasaf3,
      masYasaf2,
    },
  };
};

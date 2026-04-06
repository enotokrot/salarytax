import {
  EnhancedRsuInput,
  FinancialSummary,
  FullFinancialSummaryInput,
  KpiSummaryItem,
  MonthlySalaryInput,
  SalaryScenarioComparison,
  TaxDistributionItem,
} from '../types';
import { calculateEnhancedRsuResult } from './rsu';
import { calculateMonthlySalaryEngine } from './tax';
import { validateMonthlySalaryInput, validateRsuInput } from './validation';

/**
 * Compares two salary scenarios by reusing the same underlying salary engine.
 */
export const compareScenarios = (
  baseInput: MonthlySalaryInput,
  modifiedInput: MonthlySalaryInput,
): SalaryScenarioComparison => {
  const base = calculateMonthlySalaryEngine(baseInput);
  const modified = calculateMonthlySalaryEngine(modifiedInput);

  return {
    deltaNet: modified.net - base.net,
    deltaTax: modified.totalTax - base.totalTax,
    deltaEffectiveRate: modified.effectiveRate - base.effectiveRate,
    percentageChange: base.net !== 0 ? (modified.net - base.net) / base.net : 0,
    base,
    modified,
  };
};

/**
 * Produces a structured salary + RSU summary for downstream UI and API consumers.
 */
export const getFullFinancialSummary = (
  input: FullFinancialSummaryInput,
): FinancialSummary => {
  const monthly = calculateMonthlySalaryEngine(input);
  const warnings = validateMonthlySalaryInput(input);
  const rsuWarnings = input.rsu ? validateRsuInput(input.rsu) : [];
  const rsu = input.rsu ? calculateEnhancedRsuResult(input.rsu) : null;
  const yearlyGross = monthly.gross * 12 + (rsu?.projectedValue ?? 0);
  const yearlyTax = monthly.totalTax * 12 + (rsu?.taxDue ?? 0);

  return {
    monthly,
    yearly: {
      gross: yearlyGross,
      net: monthly.net * 12 + (rsu?.netValue ?? 0),
      tax: yearlyTax,
      pension: monthly.pensionDeduction * 12,
    },
    effectiveTaxRate: yearlyGross > 0 ? yearlyTax / yearlyGross : 0,
    breakdown: {
      incomeTax: monthly.incomeTax,
      bituachLeumi: monthly.bituachLeumi,
      health: monthly.health,
      pension: monthly.pensionDeduction,
    },
    rsu,
    warnings: [...warnings, ...rsuWarnings],
  };
};

/**
 * Creates dynamic, human-readable observations for salary and RSU results.
 */
export const generateInsights = (result: FinancialSummary): string[] => {
  const insights: string[] = [];

  if (result.effectiveTaxRate > 0.3) {
    insights.push('שיעור המס האפקטיבי כבר גבוה יחסית, ולכן כל שיפור בזיכויים ובהטבות יכול להיות משמעותי.');
  }

  if (result.monthly.pensionDeduction < result.monthly.gross * 0.06) {
    insights.push('שיעור ההפקדה לפנסיה נמוך יחסית, ולכן ייתכן שיש מקום להגדיל חיסכון ולהקטין הכנסה חייבת.');
  }

  if (result.monthly.marginalCombined >= 0.47) {
    insights.push('השיעור השולי כבר גבוה, ולכן בונוסים או הכנסה נוספת עלולים להיות ממוסים באגרסיביות.');
  }

  if (result.rsu?.track === 'ordinary_income') {
    insights.push('ה-RSU ממוסה כרגע כמסלול פירותי, ולכן ייתכן שהמתנה למסלול הוני תקטין את המס.');
  }

  if (result.rsu && result.rsu.taxBreakdown.masYasaf3 + result.rsu.taxBreakdown.masYasaf2 > 0) {
    insights.push('מס יסף נכנס לתמונה, ולכן חשוב לבדוק תזמון מכירה ושילוב עם שכר שנתי.');
  }

  if (result.warnings.length > 0) {
    insights.push('יש קלטים חריגים יחסית, ולכן כדאי לבדוק את ההנחות לפני קבלת החלטות.');
  }

  return insights;
};

/**
 * Builds top-line KPI values for cards and summary headers.
 */
export const getKpiSummary = (result: FinancialSummary): KpiSummaryItem[] => [
  { label: 'נטו חודשי', value: result.monthly.net, tone: 'positive' },
  { label: 'מס חודשי כולל', value: result.monthly.totalTax, tone: 'negative' },
  { label: 'נטו שנתי', value: result.yearly.net, tone: 'positive' },
  { label: 'מס אפקטיבי', value: result.effectiveTaxRate, tone: 'warning' },
];

/**
 * Builds chart-friendly tax distribution rows.
 */
export const getTaxDistribution = (result: FinancialSummary): TaxDistributionItem[] => [
  { label: 'נטו', value: result.monthly.net, category: 'net' },
  { label: 'מס הכנסה', value: result.monthly.incomeTax, category: 'tax' },
  { label: 'ביטוח לאומי', value: result.monthly.bituachLeumi, category: 'tax' },
  { label: 'בריאות', value: result.monthly.health, category: 'tax' },
  { label: 'פנסיה', value: result.monthly.pensionDeduction, category: 'pension' },
];

/**
 * Builds a concise narrative summary for explanatory UI text.
 */
export const getNarrativeSummary = (result: FinancialSummary): string => {
  const rsuSentence = result.rsu
    ? ` רכיב ה-RSU מוסיף נטו מוערך של ${Math.round(result.rsu.netValue).toLocaleString('he-IL')} ₪.`
    : '';

  return `מתוך שכר חודשי של ${Math.round(result.monthly.gross).toLocaleString('he-IL')} ₪, הנטו החודשי המוערך הוא ${Math.round(result.monthly.net).toLocaleString('he-IL')} ₪ ושיעור המס האפקטיבי הוא ${(result.effectiveTaxRate * 100).toFixed(1)}%.${rsuSentence}`;
};

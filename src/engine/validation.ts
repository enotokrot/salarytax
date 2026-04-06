import { EnhancedRsuInput, MonthlySalaryInput, ValidationWarning } from '../types';

/**
 * Validates salary calculator inputs without throwing or blocking execution.
 */
export const validateMonthlySalaryInput = (
  input: Partial<MonthlySalaryInput>,
): ValidationWarning[] => {
  const warnings: ValidationWarning[] = [];

  if (typeof input.gross === 'number' && (input.gross < 1000 || input.gross > 80000)) {
    warnings.push({
      field: 'gross',
      message: 'השכר החודשי מחוץ לטווח הרגיל של המחשבון (1,000–80,000 ₪).',
      severity: 'warning',
    });
  }

  if (
    typeof input.pensionRate === 'number' &&
    (input.pensionRate < 0 || input.pensionRate > 1)
  ) {
    warnings.push({
      field: 'pensionRate',
      message: 'שיעור הפנסיה צריך להיות בין 0% ל-100%.',
      severity: 'warning',
    });
  }

  if (typeof input.children === 'number' && (input.children < 0 || input.children > 12)) {
    warnings.push({
      field: 'children',
      message: 'מספר הילדים נראה חריג ביחס לשימוש הרגיל במחשבון.',
      severity: 'warning',
    });
  }

  return warnings;
};

/**
 * Validates RSU inputs without interrupting downstream calculations.
 */
export const validateRsuInput = (input: Partial<EnhancedRsuInput>): ValidationWarning[] => {
  const warnings: ValidationWarning[] = [];

  if (typeof input.rsuGain === 'number' && input.rsuGain < 0) {
    warnings.push({
      field: 'rsuGain',
      message: 'רווח RSU לא יכול להיות שלילי.',
      severity: 'warning',
    });
  }

  if (typeof input.monthsHeld === 'number' && (input.monthsHeld < 0 || input.monthsHeld > 240)) {
    warnings.push({
      field: 'monthsHeld',
      message: 'מספר החודשים מאז vesting נראה חריג.',
      severity: 'warning',
    });
  }

  if (
    typeof input.vestedFraction === 'number' &&
    (input.vestedFraction < 0 || input.vestedFraction > 1)
  ) {
    warnings.push({
      field: 'vestedFraction',
      message: 'חלק וסטד צריך להיות בין 0% ל-100%.',
      severity: 'warning',
    });
  }

  if (
    typeof input.growthRate === 'number' &&
    (input.growthRate < -1 || input.growthRate > 5)
  ) {
    warnings.push({
      field: 'growthRate',
      message: 'שיעור הצמיחה העתידי של ה-RSU נראה חריג.',
      severity: 'warning',
    });
  }

  return warnings;
};

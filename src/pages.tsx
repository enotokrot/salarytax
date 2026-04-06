import { useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AnimatedCurrency,
  AnimatedPercent,
  Field,
  Insight,
  MetricCard,
  NumberInput,
  PageHeader,
  Panel,
  Segmented,
  SelectField,
  SliderField,
} from './components';
import {
  MAS_YASAF_THRESHOLD,
  calculateAnnualRefund,
  calculateMonthlySalary,
  calculateRsuTax,
  compareScenarios,
  calculatePensionPayout,
  compactCurrency,
  currency,
  generateInsights,
  getFullFinancialSummary,
  getNarrativeSummary,
  percent,
  projectFeeImpact,
  projectPensionFromSalaryTimeline,
  validateMonthlySalaryInput,
  validateRsuInput,
} from './utils';
import { DegreeLevel, Gender, MaritalStatus } from './types';
import type { SalaryTimelinePoint } from './utils';

const chartText = '#9ca3af';
const gridStroke = 'rgba(255,255,255,0.08)';
const tooltipStyle = {
  backgroundColor: '#11141d',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: '18px',
  color: '#f0f0f0',
};

const PieTooltipContent = ({
  active,
  payload,
  gross,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; payload?: { fill?: string } }>;
  gross: number;
}) => {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const value = item.value ?? 0;
  const ratio = gross > 0 ? value / gross : 0;

  return (
    <div className="rounded-2xl border border-gold/25 bg-ink/95 px-4 py-3 text-right shadow-ambient">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-text">{item.name}</span>
        <span
          className="inline-block h-3 w-3 rounded-full"
          style={{ backgroundColor: item.payload?.fill ?? '#f0a500' }}
        />
      </div>
      <div className="mt-2 font-heading text-xl text-text">{currency(value)}</div>
      <div className="mt-1 text-xs text-muted">{percent(ratio)} מהברוטו</div>
    </div>
  );
};

const degreeOptions = [
  { value: 'none', label: 'ללא תואר' },
  { value: 'bachelor', label: 'תואר ראשון' },
  { value: 'master', label: 'תואר שני' },
];

const maritalOptions = [
  { value: 'single', label: 'רווק/ה' },
  { value: 'married', label: 'נשוי/אה' },
  { value: 'single-parent', label: 'הורה יחיד' },
];

const defaultSalaryTimeline: SalaryTimelinePoint[] = [
  { age: 25, salary: 25000 },
  { age: 30, salary: 30000 },
  { age: 35, salary: 40000 },
  { age: 40, salary: 50000 },
  { age: 45, salary: 56000 },
  { age: 50, salary: 60000 },
  { age: 60, salary: 65000 },
  { age: 67, salary: 65000 },
];

const SalaryTimelineEditor = ({
  points,
  currentAge,
  retirementAge,
  onChange,
}: {
  points: SalaryTimelinePoint[];
  currentAge: number;
  retirementAge: number;
  onChange: (points: SalaryTimelinePoint[]) => void;
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const maxSalary = Math.max(70000, ...points.map((point) => point.salary)) * 1.1;
  const width = 760;
  const height = 280;
  const padding = { top: 20, right: 20, bottom: 28, left: 52 };

  const ageToX = (age: number) =>
    padding.left +
    ((age - currentAge) / Math.max(1, retirementAge - currentAge)) *
      (width - padding.left - padding.right);
  const salaryToY = (salary: number) =>
    height - padding.bottom - (salary / maxSalary) * (height - padding.top - padding.bottom);

  const updateSalaryFromPointer = (clientY: number) => {
    if (dragIndex === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relativeY = clientY - rect.top;
    const ratio = 1 - (relativeY - padding.top) / (height - padding.top - padding.bottom);
    const salary = Math.round((Math.max(0, Math.min(1, ratio)) * maxSalary) / 500) * 500;
    onChange(points.map((point, index) => (index === dragIndex ? { ...point, salary } : point)));
  };

  const polyline = points
    .map((point) => `${ageToX(point.age)},${salaryToY(point.salary)}`)
    .join(' ');

  return (
    <div className="rounded-3xl border border-white/10 bg-surface/50 p-4">
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="text-text">גרף שכר אינטראקטיבי</span>
        <span className="text-muted">גרור/י את הנקודות למעלה או למטה כדי לשנות שכר</span>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full cursor-ns-resize"
        onMouseMove={(event) => updateSalaryFromPointer(event.clientY)}
        onMouseUp={() => setDragIndex(null)}
        onMouseLeave={() => setDragIndex(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const y = height - padding.bottom - tick * (height - padding.top - padding.bottom);
          const label = Math.round((tick * maxSalary) / 1000) * 1000;
          return (
            <g key={tick}>
              <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke={gridStroke} />
              <text x={padding.left - 10} y={y + 4} textAnchor="end" fill={chartText} fontSize="12">
                {compactCurrency(label)}
              </text>
            </g>
          );
        })}
        <polyline fill="none" stroke="#00d4aa" strokeWidth="4" points={polyline} />
        {points.map((point, index) => (
          <g key={`${point.age}-${index}`}>
            <line x1={ageToX(point.age)} x2={ageToX(point.age)} y1={height - padding.bottom} y2={padding.top} stroke="rgba(255,255,255,0.05)" />
            <circle
              cx={ageToX(point.age)}
              cy={salaryToY(point.salary)}
              r="8"
              fill={dragIndex === index ? '#f0a500' : '#0f1117'}
              stroke="#f0a500"
              strokeWidth="3"
              onMouseDown={() => setDragIndex(index)}
            />
            <text x={ageToX(point.age)} y={height - 8} textAnchor="middle" fill={chartText} fontSize="12">
              {point.age}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export const SalaryPage = () => {
  const [gross, setGross] = useState(28000);
  const [pensionRate, setPensionRate] = useState(0.06);
  const [gender, setGender] = useState<Gender>('male');
  const [children, setChildren] = useState(2);
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus>('married');
  const [degree, setDegree] = useState<DegreeLevel>('bachelor');
  const [rsuGain, setRsuGain] = useState(250000);
  const [monthsHeld, setMonthsHeld] = useState(20);
  const [salaryScenario, setSalaryScenario] = useState(35000);
  const [compareGross, setCompareGross] = useState(32000);
  const [comparePensionRate, setComparePensionRate] = useState(0.07);
  const result = useMemo(
    () => calculateMonthlySalary({ gross, pensionRate, gender, children, maritalStatus, degree }),
    [gross, pensionRate, gender, children, maritalStatus, degree],
  );
  const rsuResult = useMemo(
    () => calculateRsuTax({ rsuGain, monthlySalary: gross, monthsHeld, gender }),
    [rsuGain, gross, monthsHeld, gender],
  );
  const salarySensitivity = useMemo(() => {
    return [20000, 30000, gross, salaryScenario, 65000]
      .filter((value, index, array) => array.indexOf(value) === index)
      .sort((a, b) => a - b)
      .map((salary) => {
        const scenario = calculateRsuTax({ rsuGain, monthlySalary: salary, monthsHeld, gender });
        return {
          salary: `${salary.toLocaleString('he-IL')} ₪`,
          before: scenario.before.total,
          after: scenario.after.total,
        };
      });
  }, [gross, rsuGain, monthsHeld, gender, salaryScenario]);
  const thresholdPercent = Math.min(100, ((rsuResult.annualSalary + rsuGain) / MAS_YASAF_THRESHOLD) * 100);
  const annualSalaryTax = result.totalTax * 12;
  const combinedAnnualGross = gross * 12 + rsuGain;
  const activeRsuTrack = monthsHeld >= 24 ? rsuResult.after : rsuResult.before;
  const annualTotalTaxes = annualSalaryTax + activeRsuTrack.total;
  const annualNetAfterRsu = combinedAnnualGross - annualTotalTaxes;
  const annualSalaryOnlyNet = result.net * 12;
  const currentSummary = useMemo(
    () =>
      getFullFinancialSummary({
        gross,
        pensionRate,
        gender,
        children,
        maritalStatus,
        degree,
        rsu: {
          rsuGain,
          monthlySalary: gross,
          monthsHeld,
          gender,
          track: monthsHeld >= 24 ? 'capital_gains' : 'ordinary_income',
          totalGrantValue: rsuGain,
          vestedFraction: Math.min(1, monthsHeld / 48),
          growthRate: 0,
          monthsUntilSale: 0,
        },
      }),
    [gross, pensionRate, gender, children, maritalStatus, degree, rsuGain, monthsHeld],
  );
  const currentInsights = useMemo(() => generateInsights(currentSummary), [currentSummary]);
  const currentWarnings = useMemo(
    () => [
      ...validateMonthlySalaryInput({ gross, pensionRate, children, gender, maritalStatus, degree }),
      ...validateRsuInput({ rsuGain, monthlySalary: gross, monthsHeld, gender }),
    ],
    [gross, pensionRate, children, gender, maritalStatus, degree, rsuGain, monthsHeld],
  );
  const scenarioComparison = useMemo(
    () =>
      compareScenarios(
        { gross, pensionRate, gender, children, maritalStatus, degree },
        {
          gross: compareGross,
          pensionRate: comparePensionRate,
          gender,
          children,
          maritalStatus,
          degree,
        },
      ),
    [gross, pensionRate, gender, children, maritalStatus, degree, compareGross, comparePensionRate],
  );
  const narrativeSummary = useMemo(() => getNarrativeSummary(currentSummary), [currentSummary]);
  const monthlyDistribution = useMemo(
    () => [
      { name: 'נטו', value: result.net, fill: '#00d4aa' },
      { name: 'מס הכנסה', value: result.incomeTax, fill: '#f0a500' },
      { name: 'ביטוח לאומי + בריאות', value: result.bituachLeumi + result.health, fill: '#ef4444' },
      { name: 'פנסיה', value: result.pensionDeduction, fill: '#60a5fa' },
    ],
    [result],
  );
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 1"
        title="מחשבון שכר ישראלי"
        description="חישוב נטו חודשי מלא לפי מדרגות מס 2025, כולל נקודות זיכוי, ביטוח לאומי, בריאות, ניכוי פנסיוני וגם מכירת RSU/מניות עם מס יסף כאשר הוא רלוונטי. חישוב הילדים מניח ילדים בגילי 1–5 כי הקלט כאן הוא מספר ילדים בלבד."
        progress={12}
      />
      <div className="grid gap-6 xl:grid-cols-[1.05fr_1.4fr]">
        <Panel className="space-y-5">
          <Field label="שכר ברוטו חודשי" hint={currency(gross)}>
            <SliderField value={gross} min={1000} max={80000} step={500} onChange={setGross} />
          </Field>
          <Field label="הפרשת עובד לפנסיה" hint={percent(pensionRate)}>
            <SliderField value={pensionRate} min={0} max={0.07} step={0.005} onChange={setPensionRate} accent="#00d4aa" />
          </Field>
          <Field label="מגדר">
            <Segmented
              value={gender}
              onChange={(value) => setGender(value as Gender)}
              options={[
                { value: 'male', label: 'גבר' },
                { value: 'female', label: 'אישה' },
                { value: 'male', label: '' },
              ].slice(0, 2)}
            />
          </Field>
          <Field label="מספר ילדים">
            <NumberInput value={children} onChange={(value) => setChildren(Math.max(0, Math.min(6, value)))} max={6} />
          </Field>
          <Field label="מצב משפחתי">
            <SelectField value={maritalStatus} onChange={(value) => setMaritalStatus(value as MaritalStatus)} options={maritalOptions} />
          </Field>
          <Field label="תואר אקדמי">
            <SelectField value={degree} onChange={(value) => setDegree(value as DegreeLevel)} options={degreeOptions} />
          </Field>
          <div className="my-2 h-px bg-white/10" />
          <h2 className="font-heading text-xl text-text">מכירת RSU / מניות</h2>
          <Field label="רווח שנתי ממכירת RSU/מניות">
            <NumberInput value={rsuGain} onChange={setRsuGain} suffix="₪" step={5000} />
          </Field>
          <Field label="חודשים מאז vesting" hint={`${monthsHeld} חודשים`}>
            <SliderField value={monthsHeld} min={0} max={60} step={1} onChange={setMonthsHeld} accent={monthsHeld >= 24 ? '#22c55e' : '#f0a500'} />
          </Field>
          <div className="relative h-3 overflow-hidden rounded-full bg-white/5">
            <div className="absolute inset-y-0 right-[40%] h-full border-l border-success/50" />
            <div className="h-full bg-gradient-to-l from-gold to-success transition-all" style={{ width: `${(monthsHeld / 60) * 100}%` }} />
          </div>
          <Field label='רגישות מס יסף לפי שכר' hint={currency(salaryScenario)}>
            <SliderField value={salaryScenario} min={10000} max={70000} step={1000} onChange={setSalaryScenario} accent="#00d4aa" />
          </Field>
          {result.marginalCombined >= 0.52 ? (
            <Insight tone="red">השקל הבא שלך נכנס לאזור מס משולב אגרסיבי במיוחד של מעל 52%.</Insight>
          ) : result.marginalCombined >= 0.47 ? (
            <Insight tone="gold">השקל הבא שלך כבר ממוסה בשיעור משולב של לפחות 47%.</Insight>
          ) : null}
          <Insight tone={monthsHeld >= 24 ? 'green' : 'gold'}>
            {monthsHeld >= 24
              ? `המסלול ההוני פעיל. החיסכון מול מסלול פירותי מוערך ב-${currency(rsuResult.savingsByWaiting)}.`
              : `כרגע המכירה נופלת למסלול פירותי. המתנה ל-24 חודשים עשויה לחסוך בערך ${currency(rsuResult.savingsByWaiting)}.`}
          </Insight>
          {currentWarnings.map((warning) => (
            <Insight key={`${warning.field}-${warning.message}`} tone="gold">
              {warning.message}
            </Insight>
          ))}
        </Panel>
        <div className="grid gap-6">
          <Panel>
            <div className="grid gap-4 md:grid-cols-4">
              <MetricCard
                label="נטו חודשי"
                value={currency(result.net)}
                accent="text-teal"
                helper={`שנתי: ${currency(result.net * 12)}`}
              />
              <MetricCard label="מס חודשי כולל" value={currency(result.totalTax)} helper="כולל פנסיה, בריאות ולאומי" />
              <MetricCard label="שיעור מס אפקטיבי" value={percent(result.effectiveRate)} helper="מתוך הברוטו" />
              <MetricCard label="שיעור שולי" value={percent(result.marginalCombined)} helper="על השקל הבא" />
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-xs text-muted">מס הכנסה</div>
                <div className="mt-2 font-heading text-xl text-gold">{currency(result.incomeTax)}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-xs text-muted">לאומי + בריאות</div>
                <div className="mt-2 font-heading text-xl text-danger">{currency(result.bituachLeumi + result.health)}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-xs text-muted">פנסיה</div>
                <div className="mt-2 font-heading text-xl text-sky-400">{currency(result.pensionDeduction)}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-xs text-muted">נקודות זיכוי</div>
                <div className="mt-2 font-heading text-xl text-text">{currency(result.creditValue)}</div>
              </div>
            </div>
            <div className="mt-5 rounded-3xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-7 text-muted">
              {narrativeSummary} ההוצאה המרכזית אצלך כרגע היא {result.incomeTax > result.pensionDeduction ? 'מס הכנסה' : 'הפקדה לפנסיה'}.
            </div>
          </Panel>
          <Panel>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-xl text-text">השוואת תרחישים</h2>
              <span className="text-xs text-muted">Compare engine</span>
            </div>
            <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
              <div className="space-y-4">
                <Field label="שכר חלופי" hint={currency(compareGross)}>
                  <SliderField value={compareGross} min={1000} max={80000} step={500} onChange={setCompareGross} accent="#f0a500" />
                </Field>
                <Field label="פנסיה בתרחיש חלופי" hint={percent(comparePensionRate)}>
                  <SliderField value={comparePensionRate} min={0} max={0.07} step={0.005} onChange={setComparePensionRate} accent="#00d4aa" />
                </Field>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <MetricCard label="שינוי בנטו" value={currency(scenarioComparison.deltaNet)} accent={scenarioComparison.deltaNet >= 0 ? 'text-success' : 'text-danger'} />
                <MetricCard label="שינוי במס הכולל" value={currency(scenarioComparison.deltaTax)} accent={scenarioComparison.deltaTax <= 0 ? 'text-success' : 'text-danger'} />
                <MetricCard label="שינוי במס אפקטיבי" value={percent(scenarioComparison.deltaEffectiveRate)} accent="text-warning" />
                <MetricCard label="שינוי יחסי בנטו" value={percent(scenarioComparison.percentageChange)} accent={scenarioComparison.percentageChange >= 0 ? 'text-success' : 'text-danger'} />
              </div>
            </div>
          </Panel>
          <Panel>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-xl text-text">Insights דינמיים</h2>
              <span className="text-xs text-muted">Based on current engine result</span>
            </div>
            <div className="grid gap-3">
              {currentInsights.map((insight, index) => (
                <div key={index} className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-muted">
                  {insight}
                </div>
              ))}
              {currentInsights.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-muted">
                  לא זוהו תובנות חריגות בתרחיש הנוכחי.
                </div>
              ) : null}
            </div>
          </Panel>
          <Panel>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-xl text-text">לאן הולך הברוטו</h2>
              <span className="text-xs text-muted">חלוקה חודשית פשוטה</span>
            </div>
            <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
              <div className="mx-auto h-[260px] w-full max-w-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={monthlyDistribution}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={62}
                      outerRadius={96}
                      paddingAngle={3}
                      cx="50%"
                      cy="50%"
                    >
                      {monthlyDistribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip content={<PieTooltipContent gross={gross} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {monthlyDistribution.map((item) => (
                  <div key={item.name} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-heading text-xl text-text">{currency(item.value)}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted">{item.name}</span>
                        <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: item.fill }} />
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-muted">{percent(item.value / Math.max(gross, 1))} מהברוטו</div>
                  </div>
                ))}
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:col-span-2">
                  <div className="text-sm text-muted">מבט שנתי פשוט</div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div>
                      <div className="text-xs text-muted">ברוטו שנתי</div>
                      <div className="mt-1 font-heading text-xl text-gold">{currency(gross * 12)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted">נטו שנתי</div>
                      <div className="mt-1 font-heading text-xl text-success">{currency(annualSalaryOnlyNet)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted">ניכויים שנתיים</div>
                      <div className="mt-1 font-heading text-xl text-danger">{currency(annualSalaryTax)}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Panel>
          <Panel>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-heading text-xl text-text">חישוב מס כולל מכירת RSU</h2>
              <span className="text-xs text-muted">
                {monthsHeld >= 24 ? 'מסלול הוני אחרי 24 חודשים' : 'מסלול פירותי לפני 24 חודשים'}
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-4">
              <MetricCard label="ברוטו שנתי כולל מכירה" value={currency(combinedAnnualGross)} accent="text-gold" />
              <MetricCard label="סך מסים שנתיים" value={currency(annualTotalTaxes)} accent="text-danger" />
              <MetricCard label="נטו שנתי אחרי מכירה" value={currency(annualNetAfterRsu)} accent="text-success" />
              <MetricCard
                label="מס יסף רלוונטי"
                value={currency((monthsHeld >= 24 ? rsuResult.after.masYasaf3 + rsuResult.after.masYasaf2 : rsuResult.before.masYasaf3))}
                accent="text-warning"
              />
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-sm text-muted">שכר שנתי</div>
                <div className="mt-2 font-heading text-3xl text-text">
                  <AnimatedCurrency value={gross * 12} />
                </div>
                <div className="mt-4 grid gap-2 text-sm text-muted">
                  <div className="flex items-center justify-between">
                    <span>מסים וניכויי שכר</span>
                    <span className="text-text">{currency(annualSalaryTax)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>נטו משכר</span>
                    <span className="text-teal">{currency(result.net * 12)}</span>
                  </div>
                </div>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-sm text-muted">מכירת RSU / מניות</div>
                <div className="mt-2 font-heading text-3xl text-text">
                  <AnimatedCurrency value={rsuGain} />
                </div>
                <div className="mt-4 grid gap-2 text-sm text-muted">
                  <div className="flex items-center justify-between">
                    <span>{monthsHeld >= 24 ? 'מס רווח הון' : 'מס הכנסה על מכירה'}</span>
                    <span className="text-text">
                      {currency(monthsHeld >= 24 ? rsuResult.after.capitalTax : rsuResult.before.incomeTax)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>מס יסף 3%</span>
                    <span className="text-text">
                      {currency(monthsHeld >= 24 ? rsuResult.after.masYasaf3 : rsuResult.before.masYasaf3)}
                    </span>
                  </div>
                  {monthsHeld >= 24 ? (
                    <div className="flex items-center justify-between">
                      <span>מס יסף 2% על הון</span>
                      <span className="text-text">{currency(rsuResult.after.masYasaf2)}</span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between">
                    <span>נטו מהמכירה</span>
                    <span className="text-teal">{currency(rsuGain - activeRsuTrack.total)}</span>
                  </div>
                </div>
              </div>
            </div>
          </Panel>
          <Panel>
            <div className="mb-4 flex items-center justify-between text-sm">
              <span className="text-muted">מד סף מס יסף</span>
              <span className={rsuResult.thresholdGap >= 0 ? 'text-success' : 'text-danger'}>
                {rsuResult.thresholdGap >= 0
                  ? `${currency(rsuResult.thresholdGap)} עד הסף`
                  : `${currency(Math.abs(rsuResult.thresholdGap))} מעל הסף`}
              </span>
            </div>
            <div className="h-4 overflow-hidden rounded-full bg-white/5">
              <div className="h-full bg-gradient-to-l from-teal via-gold to-danger transition-all" style={{ width: `${thresholdPercent}%` }} />
            </div>
          </Panel>
          <div className="grid gap-6 md:grid-cols-2">
            <Panel>
              <div className="text-sm text-muted">לפני 24 חודשים</div>
              <div className="mt-3 font-heading text-3xl text-danger"><AnimatedCurrency value={rsuResult.before.total} /></div>
              <div className="mt-2 text-sm text-muted">מס שולי + מס יסף 3%</div>
              <div className="mt-4 grid gap-3">
                <MetricCard label="מס הכנסה" value={currency(rsuResult.before.incomeTax)} accent="text-danger" />
                <MetricCard label="מס יסף 3%" value={currency(rsuResult.before.masYasaf3)} accent="text-warning" />
                <MetricCard label="שיעור אפקטיבי" value={percent(rsuResult.before.effectiveRate)} />
              </div>
            </Panel>
            <Panel>
              <div className="text-sm text-muted">אחרי 24 חודשים</div>
              <div className="mt-3 font-heading text-3xl text-success"><AnimatedCurrency value={rsuResult.after.total} /></div>
              <div className="mt-2 text-sm text-muted">25% הוני + מס יסף</div>
              <div className="mt-4 grid gap-3">
                <MetricCard label="מס רווח הון" value={currency(rsuResult.after.capitalTax)} accent="text-success" />
                <MetricCard label="מס יסף 3%" value={currency(rsuResult.after.masYasaf3)} accent="text-warning" />
                <MetricCard label="מס יסף 2%" value={currency(rsuResult.after.masYasaf2)} accent="text-warning" />
              </div>
            </Panel>
          </div>
          <Panel className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{ name: 'לפני', incomeTax: rsuResult.before.incomeTax, capitalTax: 0, mas3: rsuResult.before.masYasaf3, mas2: 0 }, { name: 'אחרי', incomeTax: 0, capitalTax: rsuResult.after.capitalTax, mas3: rsuResult.after.masYasaf3, mas2: rsuResult.after.masYasaf2 }]}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: chartText }} />
                <YAxis tick={{ fill: chartText }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => currency(value)} />
                <Legend />
                <Bar dataKey="incomeTax" stackId="a" fill="#ef4444" name="מס הכנסה" radius={[8, 8, 0, 0]} />
                <Bar dataKey="capitalTax" stackId="a" fill="#22c55e" name="מס רווח הון" radius={[8, 8, 0, 0]} />
                <Bar dataKey="mas3" stackId="a" fill="#f0a500" name="מס יסף 3%" radius={[8, 8, 0, 0]} />
                <Bar dataKey="mas2" stackId="a" fill="#fb7185" name="מס יסף 2%" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Panel>
          <Panel className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salarySensitivity}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="salary" tick={{ fill: chartText }} />
                <YAxis tick={{ fill: chartText }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => currency(value)} />
                <Line dataKey="before" stroke="#ef4444" strokeWidth={3} dot={false} />
                <Line dataKey="after" stroke="#22c55e" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </Panel>
        </div>
      </div>
    </div>
  );
};

type BenefitCategory =
  | 'passive'
  | 'salary'
  | 'credits'
  | 'corporate'
  | 'timing'
  | 'special';

const benefitCards: Array<{
  title: string;
  category: BenefitCategory;
  difficulty: 'קל' | 'בינוני' | 'מורכב';
  savings: string;
  description: string;
}> = [
  { title: 'שכר דירה למגורים', category: 'passive', difficulty: 'קל', savings: '0–18,000 ₪+', description: 'השוואת מסלולי פטור, 10% ומס שולי עם הוצאות.' },
  { title: 'פאנלים סולאריים', category: 'passive', difficulty: 'בינוני', savings: 'עד 2,500 ₪', description: 'הכנסה פטורה עד 25,000 ₪ בשנה, 10% מעבר לכך.' },
  { title: 'רווחי הון מול שכר', category: 'passive', difficulty: 'בינוני', savings: 'משתנה מאוד', description: 'פער בין 25% הוני לבין מס שולי של עד 50%.' },
  { title: 'קרן השתלמות', category: 'salary', difficulty: 'קל', savings: 'אלפי ₪ בשנה', description: 'מעטפת פטורה ממס עד התקרה ומתנה מצוינת לשכיר.' },
  { title: 'מיצוי פנסיה', category: 'salary', difficulty: 'בינוני', savings: 'עד 9,000 ₪', description: 'ניכוי + זיכוי מס על הפקדות מתאימות.' },
  { title: 'קופת גמל להשקעה', category: 'salary', difficulty: 'קל', savings: 'דחיית מס ארוכת טווח', description: 'מעבר לקצבה מגיל 67 יכול להיות פטור ממס רווחי הון.' },
  { title: 'תרומות לפי סעיף 46', category: 'credits', difficulty: 'קל', savings: '35% מהתרומה', description: 'זיכוי מס מיידי על תרומות מוכרות מעל הסף.' },
  { title: 'ישובי פריפריה', category: 'credits', difficulty: 'בינוני', savings: '7%–20%', description: 'הטבת מס לתושבי ישובים מוכרים בנגב, גליל וגבול.' },
  { title: 'נקודות זיכוי על תואר', category: 'credits', difficulty: 'קל', savings: '2,904–4,356 ₪', description: 'תואר ראשון ושני מוסיפים נקודות זיכוי שנתיות.' },
  { title: 'שירות צבאי', category: 'credits', difficulty: 'בינוני', savings: 'עד 5,808 ₪', description: 'עד שתי נקודות זיכוי לפי משך השירות.' },
  { title: 'חברה בע"מ', category: 'corporate', difficulty: 'מורכב', savings: 'עשרות אלפים ₪', description: '23% מס חברות מול מס שולי אישי, עם דחיית מס חלוקה.' },
  { title: 'RSU / סעיף 102', category: 'corporate', difficulty: 'מורכב', savings: '25% במקום מס שולי', description: 'מסלול הוני לאחר 24 חודשים עשוי לחסוך משמעותית.' },
  { title: 'קיזוז הפסדי הון', category: 'timing', difficulty: 'קל', savings: 'עד 25%–50% מההפסד', description: 'לקזז רווחים לפני סוף דצמבר ולהקטין את חבות המס.' },
  { title: 'פיצול בונוסים', category: 'timing', difficulty: 'בינוני', savings: 'אלפי ₪', description: 'פיזור בונוס בין שנות מס יכול למנוע קפיצה במדרגה.' },
  { title: 'החזר חלקי שנה', category: 'timing', difficulty: 'קל', savings: 'אלפי ₪', description: 'ניכוי חודשי מניח 12 חודשי עבודה ויוצר עודף גבייה.' },
  { title: 'עולה חדש / תושב חוזר', category: 'special', difficulty: 'מורכב', savings: 'גדול מאוד', description: 'פטור ל-10 שנים על הכנסות חוץ במקרים מתאימים.' },
  { title: 'נכות', category: 'special', difficulty: 'מורכב', savings: 'משתנה', description: 'נקודות זיכוי והקלות נוספות לפי אחוזי נכות.' },
  { title: 'מזונות', category: 'special', difficulty: 'בינוני', savings: 'משתנה', description: 'במקרים מסוימים ניתן ניכוי חלקי.' },
];

export const BenefitsPage = () => {
  const [category, setCategory] = useState<BenefitCategory | 'all'>('all');
  const [rentIncome, setRentIncome] = useState(8000);
  const [rentExpenses, setRentExpenses] = useState(1200);
  const [donation, setDonation] = useState(5000);
  const [salaryAlternative, setSalaryAlternative] = useState(250000);
  const [capitalGain, setCapitalGain] = useState(250000);
  const [salaryLevel, setSalaryLevel] = useState(420000);

  const filtered = benefitCards.filter((card) => category === 'all' || card.category === category);
  const rentalComparison = {
    exempt: rentIncome <= 5654 ? 0 : (rentIncome - 5654) * 0.31 * 12,
    flat: rentIncome * 0.1 * 12,
    marginal: Math.max(0, (rentIncome - rentExpenses) * 0.35 * 12),
  };
  const donationCredit = donation >= 190 ? donation * 0.35 : 0;
  const salaryVsCapital = {
    salaryTax: salaryAlternative * 0.47,
    capitalTax: capitalGain * 0.25,
  };
  const ltd = {
    personal: salaryLevel * 0.5,
    corporate: salaryLevel * 0.23,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 2"
        title="הטבות מס ואופטימיזציה"
        description="מפת הזדמנויות אינטראקטיבית עם אסטרטגיות חוקיות להפחתת מס, מתכנון הכנסה פסיבית ועד מבנה תאגידי ותזמון מכירות."
        progress={25}
      />
      <Panel>
        <div className="flex flex-wrap gap-2">
          {[
            ['all', 'הכל'],
            ['passive', 'פסיבי'],
            ['salary', 'שכר'],
            ['credits', 'זיכויים'],
            ['corporate', 'מבנה עסקי'],
            ['timing', 'תזמון'],
            ['special', 'סטטוס מיוחד'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value as BenefitCategory | 'all')}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                category === value ? 'border-gold/50 bg-gold/10 text-gold' : 'border-white/10 text-muted hover:text-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </Panel>
      <div className="grid gap-6 xl:grid-cols-[1.05fr_1.4fr]">
        <div className="space-y-6">
          <Panel className="space-y-4">
            <h2 className="font-heading text-xl text-text">מחשבון שכר דירה</h2>
            <Field label="הכנסה חודשית משכר דירה">
              <NumberInput value={rentIncome} onChange={setRentIncome} suffix="₪" step={100} />
            </Field>
            <Field label="הוצאות חודשיות למסלול שולי">
              <NumberInput value={rentExpenses} onChange={setRentExpenses} suffix="₪" step={100} />
            </Field>
            <div className="grid gap-3 md:grid-cols-3">
              <MetricCard label="פטור" value={currency(rentalComparison.exempt)} accent="text-success" />
              <MetricCard label="10% שטוח" value={currency(rentalComparison.flat)} accent="text-gold" />
              <MetricCard label="שולי עם הוצאות" value={currency(rentalComparison.marginal)} accent="text-danger" />
            </div>
          </Panel>
          <Panel className="space-y-4">
            <h2 className="font-heading text-xl text-text">זיכוי תרומות</h2>
            <Field label="סך תרומות שנתיות">
              <NumberInput value={donation} onChange={setDonation} suffix="₪" step={100} />
            </Field>
            <MetricCard label="זיכוי מס מוערך" value={currency(donationCredit)} accent="text-success" />
          </Panel>
          <Panel className="space-y-4">
            <h2 className="font-heading text-xl text-text">רווחי הון מול שכר</h2>
            <Field label="הכנסה כאילו הייתה שכר">
              <NumberInput value={salaryAlternative} onChange={setSalaryAlternative} suffix="₪" step={1000} />
            </Field>
            <Field label="אותו סכום כרווח הון">
              <NumberInput value={capitalGain} onChange={setCapitalGain} suffix="₪" step={1000} />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <MetricCard label="מס בשכר" value={currency(salaryVsCapital.salaryTax)} accent="text-danger" />
              <MetricCard label="מס כרווח הון" value={currency(salaryVsCapital.capitalTax)} accent="text-success" />
            </div>
          </Panel>
          <Panel className="space-y-4">
            <h2 className="font-heading text-xl text-text">חברה בע"מ: נקודת איזון</h2>
            <Field label="רווח שנתי לפני מס">
              <NumberInput value={salaryLevel} onChange={setSalaryLevel} suffix="₪" step={5000} />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <MetricCard label="כיחיד במס שולי" value={currency(ltd.personal)} accent="text-danger" />
              <MetricCard label="מס חברות" value={currency(ltd.corporate)} accent="text-success" />
            </div>
          </Panel>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((card) => (
            <Panel key={card.title} className="transition hover:-translate-y-1 hover:border-gold/30">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-heading text-lg text-text">{card.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted">{card.description}</p>
                </div>
                <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-muted">{card.difficulty}</span>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-sm">
                <span className="text-muted">חיסכון שנתי מוערך</span>
                <span className="font-semibold text-gold">{card.savings}</span>
              </div>
            </Panel>
          ))}
        </div>
      </div>
    </div>
  );
};

export const RefundPage = () => {
  const [monthlyGross, setMonthlyGross] = useState(22000);
  const [monthsWorked, setMonthsWorked] = useState(7);
  const [taxWithheld, setTaxWithheld] = useState(28000);
  const [pensionWithheld, setPensionWithheld] = useState(10780);
  const [gender, setGender] = useState<Gender>('female');
  const [children, setChildren] = useState(1);
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus>('single-parent');
  const [degree, setDegree] = useState<DegreeLevel>('bachelor');
  const result = useMemo(
    () => calculateAnnualRefund({ monthlyGross, monthsWorked, taxWithheld, pensionWithheld, gender, children, maritalStatus, degree }),
    [monthlyGross, monthsWorked, taxWithheld, pensionWithheld, gender, children, maritalStatus, degree],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 3"
        title="החזר מס לשכיר/ה"
        description="מחשבון עודף ניכוי למס הכנסה כאשר השנה לא הייתה מלאה. המודל מסביר למה גביית מס חודשית רגילה לעיתים מניחה 12 חודשי עבודה ויוצרת החזר."
        progress={37}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel className="space-y-5">
          <Field label="שכר חודשי">
            <NumberInput value={monthlyGross} onChange={setMonthlyGross} suffix="₪" step={500} />
          </Field>
          <Field label="חודשים שעבדת השנה" hint={`${monthsWorked} / 12`}>
            <SliderField value={monthsWorked} min={1} max={12} step={1} onChange={setMonthsWorked} accent="#22c55e" />
          </Field>
          <Field label='מס הכנסה שנוכה (טופס 106)'>
            <NumberInput value={taxWithheld} onChange={setTaxWithheld} suffix="₪" step={500} />
          </Field>
          <Field label="הפקדות פנסיה שנוכו">
            <NumberInput value={pensionWithheld} onChange={setPensionWithheld} suffix="₪" step={500} />
          </Field>
          <Field label="מגדר">
            <Segmented
              value={gender}
              onChange={(value) => setGender(value as Gender)}
              options={[
                { value: 'male', label: 'גבר' },
                { value: 'female', label: 'אישה' },
                { value: 'male', label: '' },
              ].slice(0, 2)}
            />
          </Field>
          <Field label="מספר ילדים">
            <NumberInput value={children} onChange={(value) => setChildren(Math.max(0, Math.min(6, value)))} max={6} />
          </Field>
          <Field label="מצב משפחתי">
            <SelectField value={maritalStatus} onChange={(value) => setMaritalStatus(value as MaritalStatus)} options={maritalOptions} />
          </Field>
        </Panel>
        <div className="space-y-6">
          <Panel>
            <div className="grid gap-4 md:grid-cols-3">
              <MetricCard label="הכנסה שנתית בפועל" value={currency(result.annualIncome)} accent="text-teal" />
              <MetricCard label="חבות מס נכונה" value={currency(result.annualTaxLiability)} />
              <MetricCard
                label="החזר צפוי"
                value={currency(result.refund)}
                accent={result.refund >= 0 ? 'text-success' : 'text-danger'}
              />
            </div>
            <div className="mt-5 rounded-3xl border border-success/20 bg-success/10 p-4 text-sm text-success">
              ניתוח: המעסיק מנכה כאילו תרוויח/י שכר דומה לאורך כל 12 חודשי השנה. כשעבדת רק {monthsWorked} חודשים, ההכנסה השנתית בפועל יורדת ונוצרת גביית יתר.
            </div>
            <div className="mt-4 text-sm text-muted">
              ניתן להגיש עד 6 שנים אחורה דרך{' '}
              <a className="text-gold underline decoration-transparent transition hover:decoration-current" href="https://my.gov.il" target="_blank" rel="noreferrer">
                my.gov.il
              </a>
              . נקודות זיכוי נוספות או תרומות מוכרות עשויות להגדיל את ההחזר.
            </div>
          </Panel>
          <Panel className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={result.rawBreakdown.filter((row) => row.taxable > 0)}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="rate" tickFormatter={(value) => `${value * 100}%`} tick={{ fill: chartText }} />
                <YAxis tick={{ fill: chartText }} tickFormatter={(value) => compactCurrency(value)} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => currency(value)} />
                <Bar dataKey="tax" fill="#f0a500" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Panel>
        </div>
      </div>
    </div>
  );
};

export const RsuPage = () => {
  const [rsuGain, setRsuGain] = useState(250000);
  const [monthlySalary, setMonthlySalary] = useState(35000);
  const [monthsHeld, setMonthsHeld] = useState(20);
  const [salaryScenario, setSalaryScenario] = useState(35000);
  const [gender, setGender] = useState<Gender>('male');
  const result = useMemo(
    () => calculateRsuTax({ rsuGain, monthlySalary, monthsHeld, gender }),
    [rsuGain, monthlySalary, monthsHeld, gender],
  );
  const salarySensitivity = useMemo(() => {
    return [20000, 30000, 40000, salaryScenario, 65000].map((salary) => {
      const scenario = calculateRsuTax({ rsuGain, monthlySalary: salary, monthsHeld, gender });
      return {
        salary: `${salary.toLocaleString('he-IL')} ₪`,
        before: scenario.before.total,
        after: scenario.after.total,
      };
    });
  }, [rsuGain, monthsHeld, gender, salaryScenario]);
  const thresholdPercent = Math.min(100, ((result.annualSalary + rsuGain) / MAS_YASAF_THRESHOLD) * 100);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 4"
        title="מחשבון RSU / מניות + מס יסף"
        description="השוואת מס בין מסלול פירותי לפני 24 חודשים לבין מסלול הוני לאחר 24 חודשים, כולל מס יסף 3% והמס הנוסף של 2% על הון מעבר לסף."
        progress={50}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel className="space-y-5">
          <Field label="רווח שנתי ממכירת RSU/מניות">
            <NumberInput value={rsuGain} onChange={setRsuGain} suffix="₪" step={5000} />
          </Field>
          <Field label="שכר חודשי">
            <NumberInput value={monthlySalary} onChange={setMonthlySalary} suffix="₪" step={500} />
          </Field>
          <Field label="חודשים מאז vesting" hint={`${monthsHeld} חודשים`}>
            <SliderField value={monthsHeld} min={0} max={60} step={1} onChange={setMonthsHeld} accent={monthsHeld >= 24 ? '#22c55e' : '#f0a500'} />
          </Field>
          <div className="relative h-3 overflow-hidden rounded-full bg-white/5">
            <div className="absolute inset-y-0 right-0 w-[40%] border-l border-success/50" />
            <div className="h-full bg-gradient-to-l from-gold to-success transition-all" style={{ width: `${(monthsHeld / 60) * 100}%` }} />
          </div>
          <Field label="מגדר">
            <Segmented
              value={gender}
              onChange={(value) => setGender(value as Gender)}
              options={[
                { value: 'male', label: 'גבר' },
                { value: 'female', label: 'אישה' },
                { value: 'male', label: '' },
              ].slice(0, 2)}
            />
          </Field>
          <Field label='מה קורה אם השכר משתנה?' hint={currency(salaryScenario)}>
            <SliderField value={salaryScenario} min={10000} max={70000} step={1000} onChange={setSalaryScenario} accent="#00d4aa" />
          </Field>
          <Insight tone={monthsHeld >= 24 ? 'green' : 'gold'}>
            {monthsHeld >= 24
              ? `עברנו את סף 24 החודשים. החיסכון מול מסלול פירותי מוערך ב-${currency(result.savingsByWaiting)}.`
              : `לפני 24 חודשים ה-RSU ממוסה כהכנסת עבודה. המתנה עד 24 חודשים יכולה לחסוך בערך ${currency(result.savingsByWaiting)}.`}
          </Insight>
        </Panel>
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Panel>
              <div className="text-sm text-muted">לפני 24 חודשים</div>
              <div className="mt-3 font-heading text-3xl text-danger"><AnimatedCurrency value={result.before.total} /></div>
              <div className="mt-2 text-sm text-muted">מס שולי + מס יסף 3%</div>
              <div className="mt-4 grid gap-3">
                <MetricCard label="מס הכנסה" value={currency(result.before.incomeTax)} accent="text-danger" />
                <MetricCard label="מס יסף 3%" value={currency(result.before.masYasaf3)} accent="text-warning" />
                <MetricCard label="שיעור אפקטיבי" value={percent(result.before.effectiveRate)} />
              </div>
            </Panel>
            <Panel>
              <div className="text-sm text-muted">אחרי 24 חודשים</div>
              <div className="mt-3 font-heading text-3xl text-success"><AnimatedCurrency value={result.after.total} /></div>
              <div className="mt-2 text-sm text-muted">25% הוני + מס יסף</div>
              <div className="mt-4 grid gap-3">
                <MetricCard label="מס רווח הון" value={currency(result.after.capitalTax)} accent="text-success" />
                <MetricCard label="מס יסף 3%" value={currency(result.after.masYasaf3)} accent="text-warning" />
                <MetricCard label="מס יסף 2%" value={currency(result.after.masYasaf2)} accent="text-warning" />
              </div>
            </Panel>
          </div>
          <Panel>
            <div className="mb-4 flex items-center justify-between text-sm">
              <span className="text-muted">מד סף מס יסף</span>
              <span className={result.thresholdGap >= 0 ? 'text-success' : 'text-danger'}>
                {result.thresholdGap >= 0 ? `${currency(result.thresholdGap)} עד הסף` : `${currency(Math.abs(result.thresholdGap))} מעל הסף`}
              </span>
            </div>
            <div className="h-4 overflow-hidden rounded-full bg-white/5">
              <div className="h-full bg-gradient-to-l from-teal via-gold to-danger transition-all" style={{ width: `${thresholdPercent}%` }} />
            </div>
          </Panel>
          <Panel className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{ name: 'לפני', incomeTax: result.before.incomeTax, capitalTax: 0, mas3: result.before.masYasaf3, mas2: 0 }, { name: 'אחרי', incomeTax: 0, capitalTax: result.after.capitalTax, mas3: result.after.masYasaf3, mas2: result.after.masYasaf2 }]}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: chartText }} />
                <YAxis tick={{ fill: chartText }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => currency(value)} />
                <Legend />
                <Bar dataKey="incomeTax" stackId="a" fill="#ef4444" name="מס הכנסה" radius={[8, 8, 0, 0]} />
                <Bar dataKey="capitalTax" stackId="a" fill="#22c55e" name="מס רווח הון" radius={[8, 8, 0, 0]} />
                <Bar dataKey="mas3" stackId="a" fill="#f0a500" name="מס יסף 3%" radius={[8, 8, 0, 0]} />
                <Bar dataKey="mas2" stackId="a" fill="#fb7185" name="מס יסף 2%" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Panel>
          <Panel className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salarySensitivity}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="salary" tick={{ fill: chartText }} />
                <YAxis tick={{ fill: chartText }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => currency(value)} />
                <Line dataKey="before" stroke="#ef4444" strokeWidth={3} dot={false} />
                <Line dataKey="after" stroke="#22c55e" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </Panel>
        </div>
      </div>
    </div>
  );
};

export const AnnualDashboardPage = () => {
  const [salary, setSalary] = useState(30000);
  const [pensionRate, setPensionRate] = useState(0.06);
  const [rsuGain, setRsuGain] = useState(160000);
  const salaryData = useMemo(
    () => calculateMonthlySalary({
      gross: salary,
      pensionRate,
      gender: 'male',
      children: 2,
      maritalStatus: 'married',
      degree: 'bachelor',
    }),
    [salary, pensionRate],
  );
  const rsuData = useMemo(
    () => calculateRsuTax({ rsuGain, monthlySalary: salary, monthsHeld: 26, gender: 'male' }),
    [rsuGain, salary],
  );
  const annualGross = salary * 12 + rsuGain;
  const annualTaxes = salaryData.totalTax * 12 + rsuData.after.total;
  const annualNet = annualGross - annualTaxes;
  const distanceToThreshold = MAS_YASAF_THRESHOLD - annualGross;
  const kerenSaving = Math.min(salary * 12 * 0.075, 18840) * 0.35;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 5"
        title="דשבורד שנתי"
        description="תמונת על שנתית שמחברת בין שכר, RSU, ניכויים ומס יסף, עם תובנות פעולה ברורות לשנה הבאה."
        progress={62}
      />
      <Panel className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <div className="space-y-5">
          <Field label="שכר חודשי">
            <NumberInput value={salary} onChange={setSalary} suffix="₪" step={500} />
          </Field>
          <Field label="הפרשת עובד לפנסיה" hint={percent(pensionRate)}>
            <SliderField value={pensionRate} min={0} max={0.07} step={0.005} onChange={setPensionRate} accent="#22c55e" />
          </Field>
          <Field label="RSU/מניות שנתיים">
            <NumberInput value={rsuGain} onChange={setRsuGain} suffix="₪" step={5000} />
          </Field>
          <div className="grid gap-3 md:grid-cols-2">
            <Insight tone="gold">שיעור שולי על השקל הבא: {percent(salaryData.marginalCombined)}</Insight>
            <Insight tone={distanceToThreshold >= 0 ? 'green' : 'red'}>
              מרחק מסף מס יסף: {distanceToThreshold >= 0 ? currency(distanceToThreshold) : `מעל ב-${currency(Math.abs(distanceToThreshold))}`}
            </Insight>
            <Insight tone="green">פוטנציאל חיסכון שנתי מקרן השתלמות: {currency(kerenSaving)}</Insight>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <MetricCard label="הכנסה שנתית ברוטו" value={currency(annualGross)} accent="text-gold" />
          <MetricCard label="סך מסים וניכויים" value={currency(annualTaxes)} accent="text-danger" />
          <MetricCard label="נטו שנתי" value={currency(annualNet)} accent="text-success" />
          <MetricCard label="מס יסף" value={currency(rsuData.after.masYasaf2 + rsuData.after.masYasaf3)} accent="text-warning" />
        </div>
      </Panel>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel className="h-[330px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={[
                { name: 'שכר', net: salaryData.net * 12, tax: salaryData.totalTax * 12 },
                { name: 'RSU', net: rsuGain - rsuData.after.total, tax: rsuData.after.total },
              ]}
            >
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis dataKey="name" tick={{ fill: chartText }} />
              <YAxis tick={{ fill: chartText }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => currency(value)} />
              <Legend />
              <Bar dataKey="net" fill="#00d4aa" radius={[8, 8, 0, 0]} name="נטו" />
              <Bar dataKey="tax" fill="#f0a500" radius={[8, 8, 0, 0]} name="מסים" />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel className="h-[330px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={[
                { stage: 'ברוטו', value: annualGross, fill: '#f0a500' },
                { stage: 'ניכויים', value: annualTaxes, fill: '#ef4444' },
                { stage: 'נטו', value: annualNet, fill: '#00d4aa' },
              ]}
            >
              <CartesianGrid stroke={gridStroke} horizontal={false} />
              <XAxis type="number" tick={{ fill: chartText }} />
              <YAxis type="category" dataKey="stage" tick={{ fill: chartText }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => currency(value)} />
              <Bar dataKey="value" radius={[0, 12, 12, 0]}>
                {[0, 1, 2].map((index) => (
                  <Cell key={index} fill={['#f0a500', '#ef4444', '#00d4aa'][index]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </div>
  );
};

export const PensionPayoutPage = () => {
  const [accumulation, setAccumulation] = useState(2100000);
  const [annualReturn, setAnnualReturn] = useState(0.04);
  const [retirementAge, setRetirementAge] = useState(67);
  const [lifeExpectancy, setLifeExpectancy] = useState(88);
  const [inflation, setInflation] = useState(0.03);
  const result = useMemo(
    () => calculatePensionPayout({ accumulation, annualReturn, retirementAge, lifeExpectancy, inflation }),
    [accumulation, annualReturn, retirementAge, lifeExpectancy, inflation],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 6"
        title="מחשבון קצבת פנסיה חודשית"
        description="המרת צבירה קיימת לקצבה חודשית משוערת במונחים ריאליים ונומינליים, כולל תרחיש של דחיית פרישה בחמש שנים."
        progress={75}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel className="space-y-5">
          <Field label="צבירה נוכחית">
            <NumberInput value={accumulation} onChange={setAccumulation} suffix="₪" step={10000} />
          </Field>
          <Field label="תשואה שנתית צפויה" hint={percent(annualReturn)}>
            <SliderField value={annualReturn} min={0.01} max={0.08} step={0.005} onChange={setAnnualReturn} accent="#00d4aa" />
          </Field>
          <Field label="גיל פרישה מתוכנן" hint={`${retirementAge}`}>
            <SliderField value={retirementAge} min={55} max={75} step={1} onChange={setRetirementAge} accent="#f0a500" />
          </Field>
          <Field label="תוחלת חיים צפויה" hint={`${lifeExpectancy}`}>
            <SliderField value={lifeExpectancy} min={75} max={100} step={1} onChange={setLifeExpectancy} accent="#22c55e" />
          </Field>
          <Field label="אינפלציה צפויה" hint={percent(inflation)}>
            <SliderField value={inflation} min={0} max={0.06} step={0.005} onChange={setInflation} accent="#ef4444" />
          </Field>
          {result.runsOut ? <Insight tone="red">בתרחיש הזה הקרן נשחקת עד סוף תוחלת החיים שהוגדרה.</Insight> : <Insight tone="green">הקצבה המוערכת מחזיקה לכל אורך התקופה שהוגדרה.</Insight>}
        </Panel>
        <div className="space-y-6">
          <Panel>
            <div className="grid gap-4 md:grid-cols-3">
              <MetricCard label="קצבה חודשית ריאלית" value={currency(result.payoutReal)} accent="text-success" />
              <MetricCard label="קצבה נומינלית" value={currency(result.payoutNominal)} accent="text-gold" />
              <MetricCard label="אם תפרוש/י 5 שנים מאוחר יותר" value={currency(result.laterRetirement)} accent="text-teal" />
            </div>
          </Panel>
          <Panel className="h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={result.projection}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="age" tick={{ fill: chartText }} />
                <YAxis tick={{ fill: chartText }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => currency(value)} />
                <Line dataKey="balance" stroke="#f0a500" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </Panel>
        </div>
      </div>
    </div>
  );
};

export const PensionProjectionPage = () => {
  const [currentBalance, setCurrentBalance] = useState(180000);
  const [currentAge, setCurrentAge] = useState(25);
  const [retirementAge, setRetirementAge] = useState(67);
  const [salaryPoints, setSalaryPoints] = useState<SalaryTimelinePoint[]>(defaultSalaryTimeline);
  const [employeeContributionRate, setEmployeeContributionRate] = useState(0.065);
  const [employerContributionRate, setEmployerContributionRate] = useState(0.065);
  const [severanceRate, setSeveranceRate] = useState(0.0833);
  const [sp500Return, setSp500Return] = useState(0.07);
  const [conservativeReturn, setConservativeReturn] = useState(0.05);
  const [dollarChange, setDollarChange] = useState(-0.01);
  const [inflation, setInflation] = useState(0.03);
  const [annualFee, setAnnualFee] = useState(0.006);
  const [loadingFee, setLoadingFee] = useState(0.01);
  const [lifeExpectancy, setLifeExpectancy] = useState(90);
  const result = useMemo(
    () =>
      projectPensionFromSalaryTimeline({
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
      }),
    [currentBalance, currentAge, retirementAge, salaryPoints, employeeContributionRate, employerContributionRate, severanceRate, sp500Return, conservativeReturn, dollarChange, inflation, annualFee, loadingFee],
  );
  const lastConservative = result.conservative.points[result.conservative.points.length - 1];
  const lastSp500 = result.sp500.points[result.sp500.points.length - 1];
  const projectionData = result.salaryByAge.map((point, index) => ({
    age: point.age,
    salary: point.salary,
    conservative: result.conservative.points[index]?.balance ?? currentBalance,
    sp500: result.sp500.points[index]?.balance ?? currentBalance,
  }));
  const totalProjectedSalary = result.salaryByAge.reduce((sum, point) => sum + point.salary * 12, 0);
  const currentBaseSalary = result.salaryByAge[0]?.salary ?? 0;
  const currentMonthlyEmployeeContribution = currentBaseSalary * employeeContributionRate;
  const currentMonthlyEmployerContribution = currentBaseSalary * employerContributionRate;
  const currentMonthlySeveranceContribution = currentBaseSalary * severanceRate;
  const conservativePayout = useMemo(
    () =>
      calculatePensionPayout({
        accumulation: lastConservative?.realBalance ?? currentBalance,
        annualReturn: conservativeReturn,
        retirementAge,
        lifeExpectancy,
        inflation,
      }),
    [lastConservative?.realBalance, currentBalance, conservativeReturn, retirementAge, lifeExpectancy, inflation],
  );
  const sp500Payout = useMemo(
    () =>
      calculatePensionPayout({
        accumulation: lastSp500?.realBalance ?? currentBalance,
        annualReturn: result.effectiveSp500Return,
        retirementAge,
        lifeExpectancy,
        inflation,
      }),
    [lastSp500?.realBalance, currentBalance, result.effectiveSp500Return, retirementAge, lifeExpectancy, inflation],
  );
  const sp500PayoutNominal = useMemo(
    () =>
      calculatePensionPayout({
        accumulation: lastSp500?.balance ?? currentBalance,
        annualReturn: result.effectiveSp500Return,
        retirementAge,
        lifeExpectancy,
        inflation,
      }),
    [lastSp500?.balance, currentBalance, result.effectiveSp500Return, retirementAge, lifeExpectancy, inflation],
  );
  const addTimelinePoint = () => {
    const anchor = salaryPoints[salaryPoints.length - 1] ?? { age: currentAge, salary: 25000 };
    const nextAge = Math.min(retirementAge, anchor.age + 3);
    const nextSalary = anchor.salary;
    setSalaryPoints([...salaryPoints, { age: nextAge, salary: nextSalary }].sort((a, b) => a.age - b.age));
  };
  const updateTimelinePoint = (index: number, field: 'age' | 'salary', value: number) => {
    setSalaryPoints(
      salaryPoints
        .map((point, pointIndex) =>
          pointIndex === index
            ? {
                ...point,
                [field]:
                  field === 'age'
                    ? Math.max(currentAge, Math.min(retirementAge, Math.round(value)))
                    : Math.max(0, Math.round(value / 500) * 500),
              }
            : point,
        )
        .sort((a, b) => a.age - b.age),
    );
  };
  const removeTimelinePoint = (index: number) => {
    if (salaryPoints.length <= 2) return;
    setSalaryPoints(salaryPoints.filter((_, pointIndex) => pointIndex !== index));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 7"
        title="מחשבון צבירת פנסיה"
        description="תחזית פנסיה מבוססת מסלול שכר אמיתי לאורך השנים. אפשר להגדיר נקודות שכר לפי גיל, להזיז אותן על גרף, ולחשב הפקדות, שחיקת דולר, אינפלציה ודמי ניהול."
        progress={87}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel className="space-y-5">
          <Field label="יתרה נוכחית">
            <NumberInput value={currentBalance} onChange={setCurrentBalance} suffix="₪" step={10000} />
          </Field>
          <Field label="גיל נוכחי">
            <NumberInput value={currentAge} onChange={setCurrentAge} min={18} max={75} />
          </Field>
          <Field label="גיל פרישה">
            <NumberInput value={retirementAge} onChange={setRetirementAge} min={40} max={75} />
          </Field>
          <Field label="הפקדת עובד" hint={percent(employeeContributionRate)}>
            <SliderField value={employeeContributionRate} min={0.03} max={0.1} step={0.0025} onChange={setEmployeeContributionRate} accent="#00d4aa" />
          </Field>
          <Field label="הפקדת מעסיק" hint={percent(employerContributionRate)}>
            <SliderField value={employerContributionRate} min={0.03} max={0.1} step={0.0025} onChange={setEmployerContributionRate} accent="#f0a500" />
          </Field>
          <Field label="פיצויים" hint={percent(severanceRate, 2)}>
            <SliderField value={severanceRate} min={0.04} max={0.0833} step={0.001} onChange={setSeveranceRate} accent="#22c55e" />
          </Field>
          <Field label="תשואת S&P 500 נומינלית" hint={percent(sp500Return)}>
            <SliderField value={sp500Return} min={0.03} max={0.12} step={0.005} onChange={setSp500Return} accent="#00d4aa" />
          </Field>
          <Field label="תשואת מסלול שמרני" hint={percent(conservativeReturn)}>
            <SliderField value={conservativeReturn} min={0.02} max={0.08} step={0.005} onChange={setConservativeReturn} accent="#f0a500" />
          </Field>
          <Field label="שינוי דולר/שקל שנתי" hint={percent(dollarChange)}>
            <SliderField value={dollarChange} min={-0.03} max={0.03} step={0.005} onChange={setDollarChange} accent="#f0a500" />
          </Field>
          <Field label="אינפלציה" hint={percent(inflation)}>
            <SliderField value={inflation} min={0} max={0.05} step={0.005} onChange={setInflation} accent="#ef4444" />
          </Field>
          <Field label="תוחלת חיים לחישוב קצבה" hint={`${lifeExpectancy}`}>
            <SliderField value={lifeExpectancy} min={75} max={100} step={1} onChange={setLifeExpectancy} accent="#22c55e" />
          </Field>
          <Field label="דמי ניהול שנתיים" hint={percent(annualFee)}>
            <SliderField value={annualFee} min={0} max={0.02} step={0.001} onChange={setAnnualFee} accent="#ef4444" />
          </Field>
          <Field label="דמי טעינה על הפקדות" hint={percent(loadingFee)}>
            <SliderField value={loadingFee} min={0} max={0.03} step={0.001} onChange={setLoadingFee} accent="#fb7185" />
          </Field>
          <Insight tone="gold">
            בגיל {currentAge} ההפקדה החודשית הכוללת היא בערך {currency(currentMonthlyEmployeeContribution + currentMonthlyEmployerContribution + currentMonthlySeveranceContribution)}.
          </Insight>
        </Panel>
        <div className="space-y-6">
          <Panel>
            <div className="grid gap-4 md:grid-cols-2">
              <MetricCard
                label="מסלול שמרני: צבירה נומינלית"
                value={currency(lastConservative?.balance ?? currentBalance)}
                accent="text-gold"
                info="צבירה נומינלית היא הסכום העתידי בשקלים של אותו זמן, בלי להפחית את השפעת האינפלציה. זה המספר שתראה/י בדוח העתידי, אבל כוח הקנייה שלו נמוך יותר מהיום."
              />
              <MetricCard
                label="מסלול שמרני: בכסף של היום"
                value={currency(lastConservative?.realBalance ?? currentBalance)}
                accent="text-muted"
                info="צבירה ריאלית מתרגמת את הערך העתידי לכוח קנייה של היום, אחרי ניכוי האינפלציה שהוגדרה. זה לרוב המספר האינטואיטיבי יותר לתכנון חיים."
              />
              <MetricCard
                label="S&P: צבירה נומינלית"
                value={currency(lastSp500?.balance ?? currentBalance)}
                accent="text-success"
                info="זה הערך העתידי של הפנסיה במסלול המנייתי לאחר תשואה, שחיקת דולר ודמי ניהול. הוא עדיין נמדד בשקלים עתידיים ולא בכוח קנייה של היום."
              />
              <MetricCard
                label="S&P: בכסף של היום"
                value={currency(lastSp500?.realBalance ?? currentBalance)}
                accent="text-teal"
                info="זה הערך של מסלול ה-S&P אחרי התאמת אינפלציה. כלומר, כמה הצבירה העתידית שווה במונחי כוח קנייה של היום."
              />
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-4">
              <MetricCard
                label="סה״כ שכר חזוי"
                value={currency(totalProjectedSalary)}
                accent="text-text"
                info="זה סך כל השכר הברוטו שחזוי להיצבר לאורך כל השנים במסלול השכר שבנית. ממנו נגזרות כל ההפקדות לפנסיה."
              />
              <MetricCard
                label="סה״כ הפקדות לפנסיה"
                value={currency(result.sp500.totalContributions)}
                accent="text-gold"
                info="זה הסכום הכולל שנכנס בפועל לחיסכון לאורך השנים מעובד, מעסיק ופיצויים לפני תשואות. זה לא כולל רווחי השקעה."
              />
              <MetricCard
                label="עלות דמי ניהול"
                value={currency(result.sp500.feeDrag)}
                accent="text-danger"
                info="האומדן המצטבר של דמי טעינה ודמי ניהול שנתיים לאורך חיי החיסכון. זה כסף שנגרע מהחיסכון במקום להישאר מושקע."
              />
              <MetricCard
                label="שחיקת דולר משוערת"
                value={currency(Math.max(0, result.dollarOnlyDrag))}
                accent="text-warning"
                info="הפער המוערך בין תרחיש S&P בלי החלשות דולר לבין תרחיש עם שינוי דולר/שקל כפי שהגדרת. אם הדולר נחלש, ערך ההשקעה בשקלים נשחק."
              />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-4">
              <MetricCard
                label="עובד"
                value={currency(result.sp500.employeeContributions)}
                accent="text-teal"
                info="סך כל חלק העובד בהפקדות לאורך כל השנים. זה החלק שיורד מהשכר ונכנס לפנסיה."
              />
              <MetricCard
                label="מעסיק"
                value={currency(result.sp500.employerContributions)}
                accent="text-gold"
                info="סך כל חלק המעסיק בהפקדות לאורך השנים. זה כסף נוסף שנכנס לחיסכון מעבר להפקדת העובד."
              />
              <MetricCard
                label="פיצויים"
                value={currency(result.sp500.severanceContributions)}
                accent="text-success"
                info="סך כל רכיב הפיצויים שהופרש לאורך התקופה. בישראל זה רכיב חשוב מאוד מהחיסכון הפנסיוני."
              />
              <MetricCard
                label="סה״כ שיעור הפקדה"
                value={percent(result.totalContributionRate, 2)}
                accent="text-text"
                info="זה הסכום של שלושת שיעורי ההפקדה יחד: עובד, מעסיק ופיצויים. הוא קובע איזה חלק מהשכר מנותב לחיסכון בכל שנה."
              />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-4">
              <MetricCard
                label="קצבה שמרנית בפרישה"
                value={currency(conservativePayout.payoutReal)}
                accent="text-gold"
                helper="ברוטו בחודש, בכסף של היום"
                info="זו קצבה חודשית ריאלית ברוטו. היא מחושבת מהצבירה הריאלית, כלומר אחרי התאמת אינפלציה, ולכן מייצגת כוח קנייה של היום. היא אינה נטו אחרי מס קצבה."
              />
              <MetricCard
                label="קצבה S&P בפרישה"
                value={currency(sp500Payout.payoutReal)}
                accent="text-success"
                helper="ברוטו בחודש, בכסף של היום"
                info="זו קצבה חודשית ריאלית ברוטו במסלול ה-S&P. קודם מחשבים את הצבירה בכסף של היום ורק ממנה גוזרים את הקצבה. זו הייתה נקודת הניפוח הקודמת שתוקנה."
              />
              <MetricCard
                label="קצבה נומינלית"
                value={currency(sp500PayoutNominal.payoutNominal)}
                accent="text-teal"
                helper="ברוטו בחודש עתידי"
                info="קצבה נומינלית מחושבת מהצבירה העתידית בשקלים של גיל הפרישה. לכן היא גבוהה יותר מהקצבה הריאלית, אבל לא משקפת את כוח הקנייה של היום."
              />
              <MetricCard
                label="שנות פרישה מחושבות"
                value={`${lifeExpectancy - retirementAge} שנים`}
                accent="text-text"
                info="משך הפרישה שהמודל משתמש בו לחישוב הקצבה: מגיל הפרישה ועד תוחלת החיים שהוגדרה. תקופה ארוכה יותר מפחיתה את הקצבה החודשית."
              />
            </div>
            <div className="mt-4 rounded-2xl border border-warning/20 bg-warning/10 p-4 text-sm text-warning">
              הקצבאות המוצגות כאן הן קצבאות ברוטו לפני מס. בפועל קצבה בישראל עשויה להיות חייבת במס, אבל גובה המס תלוי בפטורים על קצבה מזכה, קיבוע זכויות, הכנסות נוספות ונקודות זיכוי, ולכן לא נכון להציג כאן נטו חד-משמעי בלי אותם נתונים.
            </div>
            <div className="mt-4 text-sm text-muted">
              התחזית משתמשת במסלול השכר שהוגדר בגרף. בין כל שתי נקודות אנחנו מבצעים אינטרפולציה ליניארית של השכר, ומהשכר הזה נגזרות ההפקדות לפנסיה בכל שנה.
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-3 text-sm">
              <div className="rounded-2xl border border-white/10 p-4">
                <div className="text-muted">עובד חודשי</div>
                <div className="mt-2 font-semibold text-text">{currency(currentMonthlyEmployeeContribution)}</div>
              </div>
              <div className="rounded-2xl border border-white/10 p-4">
                <div className="text-muted">מעסיק חודשי</div>
                <div className="mt-2 font-semibold text-text">{currency(currentMonthlyEmployerContribution)}</div>
              </div>
              <div className="rounded-2xl border border-white/10 p-4">
                <div className="text-muted">פיצויים חודשיים</div>
                <div className="mt-2 font-semibold text-text">{currency(currentMonthlySeveranceContribution)}</div>
              </div>
            </div>
          </Panel>
          <Panel>
            <SalaryTimelineEditor
              points={salaryPoints}
              currentAge={currentAge}
              retirementAge={retirementAge}
              onChange={setSalaryPoints}
            />
            <div className="mt-4 grid gap-3">
              {salaryPoints.map((point, index) => (
                <div key={`${point.age}-${index}`} className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 md:grid-cols-[1fr_1fr_auto]">
                  <NumberInput value={point.age} onChange={(value) => updateTimelinePoint(index, 'age', value)} min={currentAge} max={retirementAge} />
                  <NumberInput value={point.salary} onChange={(value) => updateTimelinePoint(index, 'salary', value)} suffix="₪" step={500} />
                  <button
                    type="button"
                    onClick={() => removeTimelinePoint(index)}
                    className="rounded-2xl border border-danger/30 px-4 py-3 text-sm text-danger transition hover:bg-danger/10"
                  >
                    מחק נקודה
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addTimelinePoint}
                className="rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3 text-sm text-gold transition hover:border-gold/50"
              >
                הוסף נקודת שכר
              </button>
            </div>
          </Panel>
          <Panel className="h-[360px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={projectionData}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="age" tick={{ fill: chartText }} />
                <YAxis tick={{ fill: chartText }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => currency(value)} />
                <Line dataKey="conservative" stroke="#f0a500" strokeWidth={3} dot={false} />
                <Line dataKey="sp500" stroke="#00d4aa" strokeWidth={3} dot={false} />
                <ReferenceLine x={retirementAge} stroke="rgba(240,165,0,0.4)" />
              </LineChart>
            </ResponsiveContainer>
          </Panel>
          <Panel className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={projectionData}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="age" tick={{ fill: chartText }} />
                <YAxis tick={{ fill: chartText }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => currency(value)} />
                <Line dataKey="salary" stroke="#60a5fa" strokeWidth={3} dot={{ r: 4, fill: '#60a5fa' }} />
              </LineChart>
            </ResponsiveContainer>
          </Panel>
        </div>
      </div>
    </div>
  );
};

export const FeesImpactPage = () => {
  const [initialBalance, setInitialBalance] = useState(380000);
  const [monthlyContribution, setMonthlyContribution] = useState(3800);
  const [years, setYears] = useState(25);
  const [grossReturn, setGrossReturn] = useState(0.06);
  const [loadingFee, setLoadingFee] = useState(0.01);
  const [annualFee, setAnnualFee] = useState(0.006);
  const result = useMemo(
    () => projectFeeImpact({ initialBalance, monthlyContribution, years, grossReturn, loadingFee, annualFee }),
    [initialBalance, monthlyContribution, years, grossReturn, loadingFee, annualFee],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 8"
        title="השפעת דמי ניהול"
        description="כמה דמי הטעינה והניהול השנתיים באמת עולים לך לאורך עשרות שנים, עם השוואה למסלול נטול עמלות ותרחישי benchmark."
        progress={100}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel className="space-y-5">
          <Field label="יתרה התחלתית">
            <NumberInput value={initialBalance} onChange={setInitialBalance} suffix="₪" step={10000} />
          </Field>
          <Field label="הפקדה חודשית">
            <NumberInput value={monthlyContribution} onChange={setMonthlyContribution} suffix="₪" step={100} />
          </Field>
          <Field label="תקופת השקעה" hint={`${years} שנים`}>
            <SliderField value={years} min={5} max={40} step={1} onChange={setYears} accent="#f0a500" />
          </Field>
          <Field label="תשואה ברוטו" hint={percent(grossReturn)}>
            <SliderField value={grossReturn} min={0.02} max={0.09} step={0.005} onChange={setGrossReturn} accent="#22c55e" />
          </Field>
          <Field label="דמי טעינה" hint={percent(loadingFee)}>
            <SliderField value={loadingFee} min={0} max={0.05} step={0.0025} onChange={setLoadingFee} accent="#ef4444" />
          </Field>
          <Field label="דמי ניהול שנתיים" hint={percent(annualFee)}>
            <SliderField value={annualFee} min={0} max={0.02} step={0.001} onChange={setAnnualFee} accent="#00d4aa" />
          </Field>
          <Insight tone="red">
            דמי הניהול האלו "אוכלים" בערך {currency(result.totalFeesPaid)} לאורך התקופה, שווה ערך לכ-{(result.totalFeesPaid / Math.max(monthlyContribution, 1)).toFixed(1)} חודשי הפקדה.
          </Insight>
        </Panel>
        <div className="space-y-6">
          <Panel>
            <div className="grid gap-4 md:grid-cols-2">
              <MetricCard label="יתרה סופית עם עמלות" value={currency(result.withFees)} accent="text-danger" />
              <MetricCard label="יתרה סופית ללא עמלות" value={currency(result.withoutFees)} accent="text-success" />
              <MetricCard label="עלות כוללת של עמלות" value={currency(result.totalFeesPaid)} accent="text-warning" />
              <MetricCard label="שיעור מהיתרה הסופית" value={percent(result.feeShare)} accent="text-gold" />
            </div>
          </Panel>
          <Panel className="h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={result.line}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="year" tick={{ fill: chartText }} />
                <YAxis tick={{ fill: chartText }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => currency(value)} />
                <Line dataKey="withFees" stroke="#ef4444" strokeWidth={3} dot={false} />
                <Line dataKey="withoutFees" stroke="#22c55e" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </Panel>
          <Panel>
            <div className="grid gap-3 md:grid-cols-3 text-sm">
              <div className="rounded-2xl border border-white/10 p-4">
                <div className="text-muted">נמוך</div>
                <div className="mt-2 font-semibold text-text">0% טעינה / 0.25% שנתי</div>
              </div>
              <div className="rounded-2xl border border-white/10 p-4">
                <div className="text-muted">בינוני</div>
                <div className="mt-2 font-semibold text-text">1% טעינה / 0.6% שנתי</div>
              </div>
              <div className="rounded-2xl border border-white/10 p-4">
                <div className="text-muted">גבוה</div>
                <div className="mt-2 font-semibold text-text">3% טעינה / 1.2% שנתי</div>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
};

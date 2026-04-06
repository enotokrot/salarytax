import { ReactNode, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAnimatedValue } from './hooks';
import { currency, percent } from './utils';
import { NavItem } from './types';

export const AppShell = ({
  navItems,
  children,
  darkMode,
  onToggleTheme,
}: {
  navItems: NavItem[];
  children: ReactNode;
  darkMode: boolean;
  onToggleTheme: () => void;
}) => (
  <div className={darkMode ? 'dark' : 'light'} dir="rtl" lang="he">
    <div className="min-h-screen pb-24 lg:pb-0">
      <div className="main-screen-background pointer-events-none fixed inset-y-0 left-0 right-0 lg:right-64" />
      <aside className="glass fixed inset-y-0 right-0 z-20 hidden w-64 border-l border-white/10 bg-surface/85 p-5 lg:block">
        <div className="mb-8">
          <div className="font-heading text-2xl font-bold text-text">Tax Alpha IL</div>
          <div className="mt-2 text-sm text-muted">דשבורד מס, RSU, פנסיה ותכנון שנתי</div>
        </div>
        <nav className="space-y-2">
          {navItems.map((item, index) => (
            <NavLink
              key={item.id}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-2xl border px-4 py-3 transition-all ${
                  isActive
                    ? 'border-gold/50 bg-card text-text'
                    : 'border-white/5 bg-white/[0.02] text-muted hover:border-white/15 hover:text-text'
                }`
              }
            >
              <span className="font-medium">{item.label}</span>
              <span
                className="grid h-10 w-10 place-items-center rounded-xl text-lg"
                style={{ backgroundColor: `${item.accent}18`, color: item.accent }}
              >
                {item.icon}
              </span>
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={onToggleTheme}
          className="mt-8 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-right text-sm text-text transition hover:border-gold/40"
        >
          מצב תצוגה: {darkMode ? 'כהה' : 'בהיר'}
        </button>
      </aside>
      <main className="relative z-10 mx-auto min-h-screen max-w-[1800px] overflow-hidden px-4 pb-10 pt-4 sm:px-6 lg:pr-72 lg:pl-8 lg:pt-8">
        <div className="relative z-10">{children}</div>
      </main>
      <nav className="glass fixed inset-x-3 bottom-3 z-30 grid grid-cols-4 gap-2 rounded-3xl border border-white/10 bg-surface/90 p-2 lg:hidden">
        {navItems.map((item) => (
          <NavLink
            key={item.id}
            to={item.path}
            className={({ isActive }) =>
              `rounded-2xl px-2 py-2 text-center text-xs transition ${
                isActive ? 'bg-card text-text' : 'text-muted'
              }`
            }
          >
            <div>{item.icon}</div>
            <div className="mt-1">{item.shortLabel}</div>
          </NavLink>
        ))}
      </nav>
    </div>
  </div>
);

export const PageHeader = ({
  eyebrow,
  title,
  description,
  progress,
}: {
  eyebrow: string;
  title: string;
  description: string;
  progress: number;
}) => (
  <div className="mb-6 animate-rise rounded-[28px] border border-white/10 bg-gradient-to-br from-card via-surface to-card p-6 sm:p-8">
    <div className="mb-3 flex items-center justify-between gap-4">
      <span className="rounded-full border border-gold/25 bg-gold/10 px-3 py-1 text-xs text-gold">
        {eyebrow}
      </span>
      <span className="text-xs text-muted">{progress}% הושלם במסע</span>
    </div>
    <h1 className="font-heading text-3xl font-bold text-text sm:text-5xl">{title}</h1>
    <p className="mt-3 max-w-3xl text-sm leading-7 text-muted sm:text-base">{description}</p>
    <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/5">
      <div
        className="h-full rounded-full bg-gradient-to-l from-gold via-warning to-teal transition-all"
        style={{ width: `${progress}%` }}
      />
    </div>
  </div>
);

export const Panel = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-[28px] border border-white/10 bg-card/90 p-5 shadow-ambient ${className}`}>
    {children}
  </section>
);

export const MetricCard = ({
  label,
  value,
  accent = 'text-gold',
  helper,
  info,
}: {
  label: string;
  value: string;
  accent?: string;
  helper?: string;
  info?: string;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative rounded-3xl border border-white/10 bg-white/[0.03] p-4">
      <button
        type="button"
        onClick={() => info && setOpen((prev) => !prev)}
        className={`w-full text-right ${info ? 'cursor-pointer' : 'cursor-default'}`}
      >
        <div className="flex items-center justify-between gap-3 text-sm text-muted">
          <span>{label}</span>
          {info ? <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px]">i</span> : null}
        </div>
        <div className={`mt-2 font-heading text-2xl font-bold ${accent}`}>{value}</div>
        {helper ? <div className="mt-1 text-xs text-muted">{helper}</div> : null}
      </button>
      {open && info ? (
        <div className="absolute inset-x-3 top-full z-20 mt-2 rounded-2xl border border-gold/20 bg-ink p-3 text-right text-xs leading-6 text-muted shadow-ambient">
          {info}
        </div>
      ) : null}
    </div>
  );
};

export const AnimatedCurrency = ({ value, className = '' }: { value: number; className?: string }) => {
  const animated = useAnimatedValue(value);
  return <span className={className}>{currency(animated)}</span>;
};

export const AnimatedPercent = ({ value, className = '' }: { value: number; className?: string }) => {
  const animated = useAnimatedValue(value);
  return <span className={className}>{percent(animated)}</span>;
};

export const Field = ({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) => (
  <label className="block">
    <div className="mb-2 flex items-center justify-between gap-4 text-sm">
      <span className="font-medium text-text">{label}</span>
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </div>
    {children}
  </label>
);

export const SliderField = ({
  value,
  min,
  max,
  step,
  onChange,
  accent = '#f0a500',
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  accent?: string;
}) => (
  <input
    type="range"
    min={min}
    max={max}
    step={step}
    value={value}
    onChange={(event) => onChange(Number(event.target.value))}
    className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/10"
    style={{
      background: `linear-gradient(to left, ${accent} ${(100 * (value - min)) / (max - min)}%, rgba(255,255,255,0.08) 0%)`,
    }}
  />
);

export const NumberInput = ({
  value,
  onChange,
  suffix,
  step = 1,
  min = 0,
  max,
}: {
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  step?: number;
  min?: number;
  max?: number;
}) => (
  <div className="flex items-center rounded-2xl border border-white/10 bg-surface px-4 py-3">
    {suffix ? <span className="ml-3 text-muted">{suffix}</span> : null}
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className="w-full bg-transparent text-right text-text outline-none"
    />
  </div>
);

export const SelectField = ({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) => (
  <select
    value={value}
    onChange={(event) => onChange(event.target.value)}
    className="w-full rounded-2xl border border-white/10 bg-surface px-4 py-3 text-text outline-none transition hover:border-gold/40"
  >
    {options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);

export const Segmented = ({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) => (
  <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-surface p-1">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        onClick={() => onChange(option.value)}
        className={`rounded-xl px-3 py-2 text-sm transition ${
          value === option.value ? 'bg-gold text-ink' : 'text-muted hover:text-text'
        }`}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export const Insight = ({
  tone,
  children,
}: {
  tone: 'gold' | 'green' | 'red';
  children: ReactNode;
}) => {
  const classes =
    tone === 'green'
      ? 'border-success/30 bg-success/10 text-success'
      : tone === 'red'
        ? 'border-danger/30 bg-danger/10 text-danger'
        : 'border-gold/30 bg-gold/10 text-gold';
  return <div className={`rounded-2xl border px-4 py-3 text-sm ${classes}`}>{children}</div>;
};

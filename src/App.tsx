import { useEffect, useMemo, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components';
import { NAV_ITEMS } from './data';
import {
  AnnualDashboardPage,
  BenefitsPage,
  FeesImpactPage,
  PensionPayoutPage,
  PensionProjectionPage,
  RefundPage,
  SalaryPage,
} from './pages';

const App = () => {
  const [darkMode, setDarkMode] = useState(true);
  const location = useLocation();

  useEffect(() => {
    const stored = window.localStorage.getItem('tax-alpha-theme');
    if (stored) {
      setDarkMode(stored === 'dark');
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.documentElement.classList.toggle('light', !darkMode);
    window.localStorage.setItem('tax-alpha-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const navItems = useMemo(() => NAV_ITEMS, []);
  const currentIndex = navItems.findIndex((item) => item.path === location.pathname);
  const progress = currentIndex >= 0 ? Math.round(((currentIndex + 1) / navItems.length) * 100) : 0;

  return (
    <AppShell navItems={navItems} darkMode={darkMode} onToggleTheme={() => setDarkMode((prev) => !prev)}>
      <div className="mb-4 flex items-center justify-between rounded-2xl border border-white/10 bg-surface/70 px-4 py-3 text-sm text-muted">
        <span>מסלול ניווט</span>
        <span>{progress}%</span>
      </div>
      <Routes>
        <Route path="/" element={<SalaryPage />} />
        <Route path="/benefits" element={<BenefitsPage />} />
        <Route path="/refund" element={<RefundPage />} />
        <Route path="/rsu" element={<SalaryPage />} />
        <Route path="/annual" element={<AnnualDashboardPage />} />
        <Route path="/payout" element={<PensionPayoutPage />} />
        <Route path="/projection" element={<PensionProjectionPage />} />
        <Route path="/fees" element={<FeesImpactPage />} />
      </Routes>
    </AppShell>
  );
};

export default App;

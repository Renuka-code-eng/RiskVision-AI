import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/layouts/AppShell';
import { AuthLayout } from '@/layouts/AuthLayout';
import { AiRiskIntelligencePage } from '@/pages/AiRiskIntelligencePage';
import { AiStockIntelligencePage } from '@/pages/AiStockIntelligencePage';
import { AlertsPage } from '@/pages/AlertsPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { GlobalNewsPage } from '@/pages/GlobalNewsPage';
import { MarketOverviewPage } from '@/pages/MarketOverviewPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PortfolioRiskPage } from '@/pages/PortfolioRiskPage';
import { RiskReportsPage } from '@/pages/RiskReportsPage';
import { ScenarioAnalysisPage } from '@/pages/ScenarioAnalysisPage';
import { SectorAnalysisPage } from '@/pages/SectorAnalysisPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { StockAnalysisPage } from '@/pages/StockAnalysisPage';
import { StressTestingPage } from '@/pages/StressTestingPage';
import { WatchlistPage } from '@/pages/WatchlistPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ClimateRiskPage } from '@/pages/risk/ClimateRiskPage';
import { CompanyRiskPage } from '@/pages/risk/CompanyRiskPage';
import { CreditRiskPage } from '@/pages/risk/CreditRiskPage';
import { GeopoliticalRiskPage } from '@/pages/risk/GeopoliticalRiskPage';
import { LiquidityRiskPage } from '@/pages/risk/LiquidityRiskPage';
import { MarketRiskPage } from '@/pages/risk/MarketRiskPage';
import { PoliticalRiskPage } from '@/pages/risk/PoliticalRiskPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Authentication Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* Main Application Workspace */}
        <Route element={<AppShell />}>
          <Route path="/" element={<DashboardPage />} />

          {/* Market Intelligence */}
          <Route path="/markets" element={<MarketOverviewPage />} />
          <Route path="/stocks" element={<StockAnalysisPage />} />
          <Route path="/ai-stock-intelligence" element={<AiStockIntelligencePage />} />
          <Route path="/portfolio-risk" element={<PortfolioRiskPage />} />
          <Route path="/sectors" element={<SectorAnalysisPage />} />

          {/* Risk Intelligence */}
          <Route path="/risk/market" element={<MarketRiskPage />} />
          <Route path="/risk/credit" element={<CreditRiskPage />} />
          <Route path="/risk/liquidity" element={<LiquidityRiskPage />} />
          <Route path="/risk/political" element={<PoliticalRiskPage />} />
          <Route path="/risk/climate" element={<ClimateRiskPage />} />
          <Route path="/risk/geopolitical" element={<GeopoliticalRiskPage />} />
          <Route path="/risk/company" element={<CompanyRiskPage />} />

          {/* Intelligence */}
          <Route path="/news" element={<GlobalNewsPage />} />
          <Route path="/ai-intelligence" element={<AiRiskIntelligencePage />} />
          <Route path="/scenarios" element={<ScenarioAnalysisPage />} />
          <Route path="/stress-testing" element={<StressTestingPage />} />

          {/* Reporting */}
          <Route path="/reports" element={<RiskReportsPage />} />
          <Route path="/watchlist" element={<WatchlistPage />} />
          <Route path="/alerts" element={<AlertsPage />} />

          {/* System */}
          <Route path="/settings" element={<SettingsPage />} />

          {/* Fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

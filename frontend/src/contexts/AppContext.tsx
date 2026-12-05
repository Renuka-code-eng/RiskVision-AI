import * as React from 'react';
import type { CurrencyCode, MarketRegion, ToastItem } from '@/types';
import { ToastNotification } from '@/components/common/ToastNotification';

interface AppContextValue {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  market: MarketRegion;
  setMarket: (market: MarketRegion) => void;
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  globalSearch: string;
  setGlobalSearch: (value: string) => void;
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const AppContext = React.createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [market, setMarket] = React.useState<MarketRegion>('GLOBAL');
  const [currency, setCurrency] = React.useState<CurrencyCode>('INR');
  const [globalSearch, setGlobalSearch] = React.useState('');
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const toggleSidebar = React.useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const dismissToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = React.useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const value = React.useMemo<AppContextValue>(
    () => ({
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebar,
      mobileMenuOpen,
      setMobileMenuOpen,
      market,
      setMarket,
      currency,
      setCurrency,
      globalSearch,
      setGlobalSearch,
      addToast,
    }),
    [
      sidebarCollapsed,
      toggleSidebar,
      mobileMenuOpen,
      market,
      currency,
      globalSearch,
      addToast,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <ToastNotification toasts={toasts} onDismiss={dismissToast} />
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = React.useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}

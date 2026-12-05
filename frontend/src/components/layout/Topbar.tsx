import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Coins,
  Globe2,
  LogIn,
  LogOut,
  Menu,
  PanelLeft,
  Settings,
  UserCircle2,
} from 'lucide-react';
import { CURRENCY_OPTIONS, MARKET_OPTIONS } from '@/constants/designTokens';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { IconButton } from '@/components/common/IconButton';
import { SearchInput } from '@/components/common/SearchInput';
import { SelectDropdown } from '@/components/common/SelectDropdown';
import { Badge } from '@/components/common/Badge';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import type { CurrencyCode, MarketRegion } from '@/types';

export function Topbar() {
  const {
    toggleSidebar,
    setMobileMenuOpen,
    market,
    setMarket,
    currency,
    setCurrency,
    globalSearch,
    setGlobalSearch,
    addToast,
  } = useAppContext();

  const { user, isAuthenticated, signOut } = useAuth();
  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const navigate = useNavigate();

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Guest Analyst';

  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && globalSearch.trim()) {
      navigate(`/stocks?q=${encodeURIComponent(globalSearch.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5EAF1] bg-white/95 backdrop-blur-xs">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <IconButton
            label="Open navigation drawer"
            className="lg:hidden"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </IconButton>

          <IconButton
            label="Toggle sidebar width"
            variant="ghost"
            className="hidden lg:inline-flex"
            onClick={toggleSidebar}
          >
            <PanelLeft className="h-4 w-4" />
          </IconButton>

          <div className="hidden xl:block shrink-0 pr-2">
            <Breadcrumbs />
          </div>

          <div className="w-full max-w-md">
            <SearchInput
              value={globalSearch}
              onChange={setGlobalSearch}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search stocks, companies, events..."
              shortcutHint="Enter"
              aria-label="Global search"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="positive" className="hidden xl:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
            Markets Open
          </Badge>

          <div className="hidden md:block">
            <SelectDropdown
              ariaLabel="Market selector"
              size="sm"
              icon={<Globe2 className="h-3.5 w-3.5" />}
              options={MARKET_OPTIONS}
              value={market}
              onChange={(val) => {
                setMarket(val as MarketRegion);
                addToast({
                  title: 'Market scope updated',
                  description: `Active market set to ${val}.`,
                  variant: 'info',
                });
              }}
            />
          </div>

          <div className="hidden sm:block">
            <SelectDropdown
              ariaLabel="Currency selector"
              size="sm"
              icon={<Coins className="h-3.5 w-3.5" />}
              options={CURRENCY_OPTIONS}
              value={currency}
              onChange={(val) => {
                setCurrency(val as CurrencyCode);
                addToast({
                  title: 'Display currency updated',
                  description: `Values formatted in ${val}.`,
                  variant: 'info',
                });
              }}
            />
          </div>

          <div className="relative">
            <IconButton
              label="Notifications"
              size="md"
              onClick={() => {
                setNotificationsOpen((prev) => !prev);
                setProfileMenuOpen(false);
              }}
            >
              <span className="relative">
                <Bell className="h-4 w-4" />
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#DC2626] ring-2 ring-white" />
              </span>
            </IconButton>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-[12px] border border-[#E5EAF1] bg-white p-3 shadow-lg z-40">
                <div className="flex items-center justify-between pb-2 border-b border-[#E5EAF1]">
                  <span className="text-xs font-semibold text-[#172033]">
                    Risk Notifications
                  </span>
                  <Link
                    to="/alerts"
                    onClick={() => setNotificationsOpen(false)}
                    className="text-xs font-medium text-[#2563EB] hover:underline"
                  >
                    Manage alerts
                  </Link>
                </div>
                <div className="py-3 space-y-2 text-xs">
                  <div className="rounded-[8px] bg-[#F7F9FC] p-2.5">
                    <p className="font-semibold text-[#172033]">Red Sea Freight Disruption</p>
                    <p className="mt-0.5 text-[#64748B]">
                      High geopolitical logistics alert affecting Energy & Auto exports.
                    </p>
                  </div>
                  <div className="rounded-[8px] bg-[#F7F9FC] p-2.5">
                    <p className="font-semibold text-[#172033]">India VIX at 14.28</p>
                    <p className="mt-0.5 text-[#64748B]">
                      Market volatility remains within contained regime.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((prev) => !prev);
                setNotificationsOpen(false);
              }}
              aria-label="User profile menu"
              className="flex items-center gap-2 rounded-[10px] border border-[#E5EAF1] bg-white px-2.5 h-10 hover:bg-[#F7F9FC] transition-colors cursor-pointer"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-[11px] font-bold text-white">
                {initials}
              </div>
              <span className="hidden lg:inline text-xs font-semibold text-[#172033] max-w-[110px] truncate">
                {displayName}
              </span>
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-[12px] border border-[#E5EAF1] bg-white p-1.5 shadow-lg z-40">
                <div className="px-3 py-2 border-b border-[#E5EAF1]">
                  <p className="text-xs font-semibold text-[#172033] truncate">{displayName}</p>
                  <p className="text-[11px] text-[#94A3B8] truncate">
                    {isAuthenticated ? user?.email : 'Preview Workspace (Sign in to sync)'}
                  </p>
                </div>
                <Link
                  to="/settings"
                  onClick={() => setProfileMenuOpen(false)}
                  className="mt-1 flex items-center gap-2 rounded-[8px] px-3 py-2 text-xs font-medium text-[#172033] hover:bg-[#F7F9FC]"
                >
                  <Settings className="h-3.5 w-3.5 text-[#64748B]" />
                  Settings
                </Link>
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={async () => {
                      setProfileMenuOpen(false);
                      await signOut();
                      addToast({ title: 'Signed out', variant: 'info' });
                      navigate('/login');
                    }}
                    className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-[#DC2626]/5 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-[8px] px-3 py-2 text-xs font-medium text-[#172033] hover:bg-[#F7F9FC]"
                    >
                      <LogIn className="h-3.5 w-3.5 text-[#64748B]" />
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-[8px] px-3 py-2 text-xs font-medium text-[#172033] hover:bg-[#F7F9FC]"
                    >
                      <UserCircle2 className="h-3.5 w-3.5 text-[#64748B]" />
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#E5EAF1] bg-[#F7F9FC] px-4 py-2 xl:hidden">
        <Breadcrumbs />
        <span className="text-[11px] font-semibold text-[#64748B] sm:hidden">
          {market} • {currency}
        </span>
      </div>
    </header>
  );
}

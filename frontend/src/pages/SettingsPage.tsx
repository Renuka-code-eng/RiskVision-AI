import * as React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { apiPatch } from '@/api/client';
import { isSupabaseConfigured, SUPABASE_PROJECT_ID } from '@/api/supabase';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  SectionHeader,
  SelectDropdown,
} from '@/components/common';
import { CURRENCY_OPTIONS, MARKET_OPTIONS } from '@/constants/designTokens';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { useBackendHealth } from '@/services/healthService';
import type { CurrencyCode, MarketRegion } from '@/types';

export function SettingsPage() {
  const { market, setMarket, currency, setCurrency, addToast } = useAppContext();
  const { user, isAuthenticated } = useAuth();
  const { data: health } = useBackendHealth();

  const [fullName, setFullName] = React.useState(
    (user?.user_metadata?.full_name as string | undefined) || ''
  );
  const [organization, setOrganization] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      addToast({
        title: 'Sign in required',
        description: 'Sign in via /login to persist profile and preference updates.',
        variant: 'warning',
      });
      return;
    }
    setSaving(true);
    try {
      await apiPatch('/users/me/profile', {
        full_name: fullName || undefined,
        organization: organization || undefined,
      });
      await apiPatch('/users/me/preferences', {
        default_market: market,
        default_currency: currency,
      });
      addToast({ title: 'Settings saved to Supabase', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Failed to save settings',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Methodology"
        description="Manage analyst profile, default market/currency preferences, and verify platform connectivity."
        badge={<Badge variant="primary">Institutional Light Theme</Badge>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 space-y-4">
          <SectionHeader
            title="Account & Workspace Preferences"
            subtitle={
              isAuthenticated
                ? `Signed in as ${user?.email}`
                : 'Sign in to sync profile settings with PostgreSQL'
            }
          />
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1">Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Risk Analyst"
                  className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1">Organization</label>
                <input
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Equity Research Desk"
                  className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SelectDropdown
                label="Default Market Scope"
                options={MARKET_OPTIONS}
                value={market}
                onChange={(v) => setMarket(v as MarketRegion)}
              />
              <SelectDropdown
                label="Display Currency"
                options={CURRENCY_OPTIONS}
                value={currency}
                onChange={(v) => setCurrency(v as CurrencyCode)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button type="submit" size="sm" isLoading={saving}>
                Save Preferences
              </Button>
              {!isAuthenticated && (
                <Button asChild variant="outline" size="sm">
                  <Link to="/login">Sign In</Link>
                </Button>
              )}
            </div>
          </form>
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <SectionHeader
            title="System & Data Integrity"
            subtitle="Live infrastructure diagnostics"
            action={<ShieldCheck className="h-4 w-4 text-[#16A34A]" />}
          />
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between rounded-[8px] bg-[#F7F9FC] p-3">
              <span className="text-[#64748B]">FastAPI Backend</span>
              <Badge variant={health ? 'positive' : 'warning'}>
                {health ? `${health.status} (${health.version})` : 'Offline'}
              </Badge>
            </div>
            <div className="flex justify-between rounded-[8px] bg-[#F7F9FC] p-3">
              <span className="text-[#64748B]">Supabase Project</span>
              <Badge variant={isSupabaseConfigured ? 'positive' : 'warning'}>
                {isSupabaseConfigured ? SUPABASE_PROJECT_ID : 'Unconfigured'}
              </Badge>
            </div>
            <div className="flex justify-between rounded-[8px] bg-[#F7F9FC] p-3">
              <span className="text-[#64748B]">Theme Policy</span>
              <Badge variant="neutral">Light Theme Only</Badge>
            </div>
          </div>
          <p className="text-[11px] text-[#64748B] leading-relaxed border-t border-[#E5EAF1] pt-3">
            RiskVision AI is an analytical research and risk intelligence tool, not a guaranteed
            price prediction system. Sample data is explicitly labeled across preview modules.
          </p>
        </Card>
      </div>
    </div>
  );
}

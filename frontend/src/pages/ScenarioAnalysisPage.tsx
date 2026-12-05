import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Save } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  MetricCard,
  Modal,
  PageHeader,
  SectionHeader,
  type DataTableColumn,
} from '@/components/common';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCreateScenario, useScenarios } from '@/hooks/useRiskVisionApi';
import type { ScenarioRecord } from '@/types';

const scenarioSchema = z.object({
  name: z.string().min(2, 'Scenario name is required'),
  description: z.string().optional(),
  scenario_type: z.enum(['bullish', 'base', 'bearish', 'macro_shock', 'custom']),
});

type ScenarioForm = z.infer<typeof scenarioSchema>;

export function ScenarioAnalysisPage() {
  const { addToast } = useAppContext();
  const { isAuthenticated } = useAuth();
  const { data: savedScenarios } = useScenarios();
  const createScenario = useCreateScenario();

  const [rateBps, setRateBps] = React.useState(50);
  const [inflationPct, setInflationPct] = React.useState(1.0);
  const [equityPct, setEquityPct] = React.useState(-8.0);
  const [fxPct, setFxPct] = React.useState(2.5);
  const [commodityPct, setCommodityPct] = React.useState(10.0);
  const [saveOpen, setSaveOpen] = React.useState(false);

  const form = useForm<ScenarioForm>({
    resolver: zodResolver(scenarioSchema),
    defaultValues: { name: '', description: '', scenario_type: 'macro_shock' },
  });

  // Illustrative factor sensitivity preview (full engine runs in Phase 7)
  const estimatedImpact =
    equityPct * 0.96 - (rateBps / 100) * 1.8 - inflationPct * 0.7 - commodityPct * 0.12 + fxPct * 0.35;

  const scenarioRows: ScenarioRecord[] = savedScenarios?.items ?? [
    {
      id: 'tmpl-1',
      name: 'RBI +50bps Rate Tightening',
      scenario_type: 'macro_shock',
      interest_rate_shock_bps: 50,
      inflation_shock_pct: 0.8,
      equity_market_shock_pct: -6.0,
      fx_shock_pct: 1.5,
      commodity_shock_pct: 5.0,
    },
    {
      id: 'tmpl-2',
      name: 'Disinflation & Growth Rally',
      scenario_type: 'bullish',
      interest_rate_shock_bps: -50,
      inflation_shock_pct: -1.0,
      equity_market_shock_pct: 12.0,
      fx_shock_pct: -1.2,
      commodity_shock_pct: -8.0,
    },
  ];

  const columns: DataTableColumn<ScenarioRecord>[] = [
    { key: 'name', header: 'Scenario', sortable: true, sortValue: (r) => r.name, render: (r) => <span className="font-semibold text-[#172033]">{r.name}</span> },
    { key: 'type', header: 'Type', render: (r) => <Badge variant="primary" className="capitalize">{r.scenario_type.replace('_', ' ')}</Badge> },
    { key: 'rate', header: 'Rate Shock', align: 'right', render: (r) => <span className="rv-tabular">{r.interest_rate_shock_bps} bps</span> },
    { key: 'eq', header: 'Equity Shock', align: 'right', render: (r) => <span className="rv-tabular">{r.equity_market_shock_pct}%</span> },
    { key: 'fx', header: 'FX Shock', align: 'right', render: (r) => <span className="rv-tabular">{r.fx_shock_pct}%</span> },
  ];

  const handleSave = async (values: ScenarioForm) => {
    if (!isAuthenticated) {
      addToast({
        title: 'Sign in required to save scenarios',
        description: 'Sign in via /login to persist scenarios in Supabase.',
        variant: 'warning',
      });
      return;
    }
    try {
      await createScenario.mutateAsync({
        ...values,
        interest_rate_shock_bps: rateBps,
        inflation_shock_pct: inflationPct,
        equity_market_shock_pct: equityPct,
        fx_shock_pct: fxPct,
        commodity_shock_pct: commodityPct,
      });
      setSaveOpen(false);
      form.reset();
      addToast({ title: 'Scenario saved to Supabase', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Failed to save scenario',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scenario Analysis"
        description="Configure hypothetical macro shock assumptions and inspect estimated portfolio sensitivity."
        badge={<Badge variant="warning">Interactive Preview • Phase 7 Engine</Badge>}
        actions={
          <Button size="sm" leftIcon={<Save className="h-3.5 w-3.5" />} onClick={() => setSaveOpen(true)}>
            Save Scenario
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <MetricCard
          title="Estimated Portfolio Impact"
          value={`${estimatedImpact >= 0 ? '+' : ''}${estimatedImpact.toFixed(2)}%`}
          deltaType={estimatedImpact >= 0 ? 'positive' : 'negative'}
          subtitle="Sensitivity Preview"
        />
        <MetricCard title="Rate Shock Input" value={`${rateBps} bps`} subtitle="Policy Curve Shift" />
        <MetricCard title="Equity Market Shock" value={`${equityPct}%`} subtitle="Benchmark Assumption" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 space-y-4">
          <SectionHeader title="Macro Shock Assumptions" subtitle="Adjust factor sliders (assumptions disclosed)" />
          {[
            { label: 'Interest Rate Shock (bps)', value: rateBps, min: -150, max: 250, step: 25, set: setRateBps, unit: 'bps' },
            { label: 'Inflation Shock (%)', value: inflationPct, min: -2, max: 4, step: 0.5, set: setInflationPct, unit: '%' },
            { label: 'Equity Market Shock (%)', value: equityPct, min: -30, max: 25, step: 1, set: setEquityPct, unit: '%' },
            { label: 'USD/INR FX Shock (%)', value: fxPct, min: -10, max: 15, step: 0.5, set: setFxPct, unit: '%' },
            { label: 'Commodity / Crude Shock (%)', value: commodityPct, min: -30, max: 40, step: 2, set: setCommodityPct, unit: '%' },
          ].map((ctrl) => (
            <div key={ctrl.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[#172033]">{ctrl.label}</span>
                <span className="rv-tabular font-semibold text-[#2563EB]">
                  {ctrl.value} {ctrl.unit}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step}
                value={ctrl.value}
                onChange={(e) => ctrl.set(Number(e.target.value))}
                className="w-full accent-[#2563EB] cursor-pointer"
              />
            </div>
          ))}
        </Card>

        <Card className="lg:col-span-7 space-y-4">
          <SectionHeader
            title="Saved & Template Scenarios"
            subtitle={isAuthenticated ? 'Synced with /api/v1/scenarios' : 'Template preview scenarios'}
          />
          <DataTable columns={columns} data={scenarioRows} rowKey={(r) => r.id} />
        </Card>
      </div>

      <Modal open={saveOpen} onOpenChange={setSaveOpen} title="Save Scenario Configuration">
        <form onSubmit={form.handleSubmit(handleSave)} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">Scenario Name</label>
            <input
              {...form.register('name')}
              placeholder="e.g., Crude +20% Supply Shock"
              className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
            />
            {form.formState.errors.name && (
              <p className="mt-1 text-xs text-[#DC2626]">{form.formState.errors.name.message}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">Scenario Type</label>
            <select
              {...form.register('scenario_type')}
              className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
            >
              <option value="macro_shock">Macro Shock</option>
              <option value="bullish">Bullish</option>
              <option value="base">Base</option>
              <option value="bearish">Bearish</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setSaveOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={createScenario.isPending}>
              Save Scenario
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

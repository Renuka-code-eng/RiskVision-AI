import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { BellPlus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Modal,
  PageHeader,
  RiskBadge,
  SectionHeader,
  type DataTableColumn,
} from '@/components/common';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { useAlerts, useCreateAlert, useDeleteAlert } from '@/hooks/useRiskVisionApi';
import type { AlertRecord } from '@/types';

const alertSchema = z.object({
  title: z.string().min(3, 'Title is required'),
  symbol: z.string().optional(),
  alert_type: z.enum(['price_threshold', 'volatility_spike', 'var_breach', 'risk_score', 'geopolitical_event']),
  condition_operator: z.enum(['gt', 'gte', 'lt', 'lte', 'eq']),
  threshold_value: z.coerce.number(),
  severity: z.enum(['low', 'moderate', 'elevated', 'high', 'critical']),
});

const PREVIEW_ALERTS: AlertRecord[] = [
  {
    id: 'al-1',
    symbol: 'TATAMOTORS',
    title: 'Volatility Exceeds 30% Annualized',
    alert_type: 'volatility_spike',
    condition_operator: 'gt',
    threshold_value: 30,
    severity: 'elevated',
    is_active: true,
  },
  {
    id: 'al-2',
    symbol: 'RELIANCE',
    title: 'Geopolitical Maritime Risk Score > 75',
    alert_type: 'geopolitical_event',
    condition_operator: 'gt',
    threshold_value: 75,
    severity: 'high',
    is_active: true,
  },
];

export function AlertsPage() {
  const { addToast } = useAppContext();
  const { isAuthenticated } = useAuth();
  const { data: alertsData } = useAlerts();
  const createAlert = useCreateAlert();
  const deleteAlert = useDeleteAlert();

  const [modalOpen, setModalOpen] = React.useState(false);

  const form = useForm<z.infer<typeof alertSchema>>({
    resolver: zodResolver(alertSchema),
    defaultValues: {
      title: '',
      symbol: 'INFY',
      alert_type: 'risk_score',
      condition_operator: 'gt',
      threshold_value: 60,
      severity: 'elevated',
    },
  });

  const liveRows = alertsData?.items ?? [];
  const usingLive = isAuthenticated && liveRows.length > 0;
  const rows = usingLive ? liveRows : PREVIEW_ALERTS;

  const columns: DataTableColumn<AlertRecord>[] = [
    { key: 'title', header: 'Alert Rule', sortable: true, sortValue: (r) => r.title, render: (r) => <span className="font-semibold text-[#172033]">{r.title}</span> },
    { key: 'symbol', header: 'Subject', render: (r) => <Badge variant="neutral">{r.symbol || 'Global'}</Badge> },
    { key: 'rule', header: 'Condition', render: (r) => <span className="rv-tabular text-xs">{r.alert_type} ({r.condition_operator} {r.threshold_value})</span> },
    { key: 'severity', header: 'Severity', align: 'right', render: (r) => <RiskBadge level={r.severity} /> },
    {
      key: 'del',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          aria-label={`Delete alert ${r.title}`}
          onClick={async () => {
            if (!usingLive) {
              addToast({ title: 'Preview rule', description: 'Sign in to create/delete live rules.', variant: 'info' });
              return;
            }
            await deleteAlert.mutateAsync(r.id);
            addToast({ title: 'Alert rule deleted', variant: 'success' });
          }}
          className="rounded p-1.5 text-[#64748B] hover:bg-[#DC2626]/10 hover:text-[#DC2626] cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alerts & Notifications"
        description="Configure threshold-based risk alerts for volatility spikes, VaR breaches, and global events."
        badge={usingLive ? <Badge variant="positive">Synced with Supabase</Badge> : <Badge variant="warning">Preview Alert Rules</Badge>}
        actions={
          <Button size="sm" leftIcon={<BellPlus className="h-3.5 w-3.5" />} onClick={() => setModalOpen(true)}>
            New Alert Rule
          </Button>
        }
      />

      <Card className="space-y-4">
        <SectionHeader title="Configured Alert Rules" subtitle="Automated risk monitoring rules" />
        <DataTable columns={columns} data={rows} rowKey={(r) => r.id} />
      </Card>

      <Modal open={modalOpen} onOpenChange={setModalOpen} title="Create Alert Rule">
        <form
          onSubmit={form.handleSubmit(async (values) => {
            if (!isAuthenticated) {
              addToast({ title: 'Sign in required', variant: 'warning' });
              return;
            }
            await createAlert.mutateAsync(values);
            setModalOpen(false);
            form.reset();
            addToast({ title: 'Alert rule saved', variant: 'success' });
          })}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">Rule Title</label>
            <input {...form.register('title')} placeholder="e.g., INFY Risk Score > 60" className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Symbol</label>
              <input {...form.register('symbol')} className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Severity</label>
              <select {...form.register('severity')} className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm">
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="elevated">Elevated</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Alert Type</label>
              <select {...form.register('alert_type')} className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm">
                <option value="risk_score">Risk Score</option>
                <option value="volatility_spike">Volatility Spike</option>
                <option value="price_threshold">Price Threshold</option>
                <option value="var_breach">VaR Breach</option>
                <option value="geopolitical_event">Geopolitical Event</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Threshold</label>
              <input type="number" step="any" {...form.register('threshold_value')} className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={createAlert.isPending}>Save Rule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

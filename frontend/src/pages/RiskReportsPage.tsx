import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FilePlus2, FileText } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Modal,
  PageHeader,
  SectionHeader,
  type DataTableColumn,
} from '@/components/common';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCreateRiskReport, useRiskReports } from '@/hooks/useRiskVisionApi';
import type { RiskReportRecord } from '@/types';

const reportSchema = z.object({
  title: z.string().min(3, 'Report title is required'),
  report_type: z.enum(['stock_research', 'portfolio_risk', 'scenario_summary', 'global_risk_brief']),
  subject_symbol: z.string().optional(),
  analysis_period: z.string().min(1),
  executive_summary: z.string().optional(),
});

type ReportForm = z.infer<typeof reportSchema>;

const PREVIEW_REPORTS: RiskReportRecord[] = [
  {
    id: 'rep-1',
    title: 'Infosys (INFY.NSE) Multi-Dimensional Risk Dossier',
    report_type: 'stock_research',
    subject_symbol: 'INFY',
    analysis_period: '1Y',
    executive_summary: 'Moderate volatility (21.4%), strong ROE (31.2%), primary sensitivity to US BFSI IT budgets.',
    status: 'generated',
    created_at: '2026-12-05T09:00:00Z',
  },
  {
    id: 'rep-2',
    title: 'Core India Equity Portfolio VaR & Concentration Brief',
    report_type: 'portfolio_risk',
    subject_symbol: 'NIFTY50',
    analysis_period: '6M',
    executive_summary: '1D 95% VaR at -1.84%; IT concentration at 41.2% with 0.82 INFY-TCS correlation.',
    status: 'generated',
    created_at: '2026-12-04T15:30:00Z',
  },
];

export function RiskReportsPage() {
  const { addToast } = useAppContext();
  const { isAuthenticated } = useAuth();
  const { data: reportsData } = useRiskReports();
  const createReport = useCreateRiskReport();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [selectedReport, setSelectedReport] = React.useState<RiskReportRecord | null>(null);

  const form = useForm<ReportForm>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      title: '',
      report_type: 'stock_research',
      subject_symbol: 'INFY',
      analysis_period: '1Y',
      executive_summary: '',
    },
  });

  const rows = reportsData?.items?.length ? reportsData.items : PREVIEW_REPORTS;

  const columns: DataTableColumn<RiskReportRecord>[] = [
    {
      key: 'title',
      header: 'Report Title',
      sortable: true,
      sortValue: (r) => r.title,
      render: (r) => (
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#2563EB] shrink-0" />
          <span className="font-semibold text-[#172033]">{r.title}</span>
        </div>
      ),
    },
    { key: 'type', header: 'Type', render: (r) => <Badge variant="primary" className="capitalize">{r.report_type.replace('_', ' ')}</Badge> },
    { key: 'symbol', header: 'Subject', render: (r) => <span className="font-medium">{r.subject_symbol || 'Portfolio'}</span> },
    { key: 'period', header: 'Horizon', render: (r) => <Badge variant="neutral">{r.analysis_period}</Badge> },
    { key: 'status', header: 'Status', align: 'right', render: (r) => <Badge variant="positive" className="capitalize">{r.status}</Badge> },
  ];

  const handleCreate = async (values: ReportForm) => {
    if (!isAuthenticated) {
      addToast({
        title: 'Sign in required',
        description: 'Sign in via /login to save reports to PostgreSQL.',
        variant: 'warning',
      });
      return;
    }
    try {
      await createReport.mutateAsync(values);
      setCreateOpen(false);
      form.reset();
      addToast({ title: 'Report saved to Supabase', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Report creation failed',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risk Reports"
        description="Structured equity and portfolio risk research dossiers with source attribution and export views."
        badge={
          reportsData?.items?.length ? (
            <Badge variant="positive">Synced with Supabase</Badge>
          ) : (
            <Badge variant="warning">Preview Reports • Phase 8 Export</Badge>
          )
        }
        actions={
          <Button size="sm" leftIcon={<FilePlus2 className="h-3.5 w-3.5" />} onClick={() => setCreateOpen(true)}>
            Create Report
          </Button>
        }
      />

      <Card className="space-y-4">
        <SectionHeader title="Generated & Draft Reports" subtitle="Click a row to preview report summary" />
        <DataTable
          columns={columns}
          data={rows}
          rowKey={(r) => r.id}
          onRowClick={setSelectedReport}
          pageSize={6}
        />
      </Card>

      <Modal
        open={Boolean(selectedReport)}
        onOpenChange={(o) => !o && setSelectedReport(null)}
        title={selectedReport?.title || 'Report Preview'}
        description={`Type: ${selectedReport?.report_type} • Horizon: ${selectedReport?.analysis_period}`}
        footer={
          <Button size="sm" onClick={() => setSelectedReport(null)}>
            Close
          </Button>
        }
      >
        <div className="space-y-2 text-xs text-[#475569] leading-relaxed">
          <p>{selectedReport?.executive_summary || 'Structured summary ready for PDF/Markdown export in Phase 8.'}</p>
        </div>
      </Modal>

      <Modal open={createOpen} onOpenChange={setCreateOpen} title="Create Risk Report">
        <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">Report Title</label>
            <input
              {...form.register('title')}
              placeholder="e.g., Q4 Equity Risk Assessment"
              className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
            />
            {form.formState.errors.title && (
              <p className="mt-1 text-xs text-[#DC2626]">{form.formState.errors.title.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Report Type</label>
              <select
                {...form.register('report_type')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              >
                <option value="stock_research">Stock Research</option>
                <option value="portfolio_risk">Portfolio Risk</option>
                <option value="scenario_summary">Scenario Summary</option>
                <option value="global_risk_brief">Global Risk Brief</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Subject Symbol</label>
              <input
                {...form.register('subject_symbol')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">Executive Summary</label>
            <textarea
              rows={3}
              {...form.register('executive_summary')}
              className="w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={createReport.isPending}>
              Save Report
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

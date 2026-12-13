import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Download, FilePlus2, FileText, Sparkles } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  SectionHeader,
  type DataTableColumn,
} from '@/components/common';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  useCreateRiskReport,
  useGenerateRiskReport,
  useRiskReports,
  type GeneratedReportResponse,
} from '@/hooks/useRiskVisionApi';
import type { RiskReportRecord } from '@/types';

const reportSchema = z.object({
  title: z.string().optional(),
  report_type: z.enum(['stock_research', 'portfolio_risk', 'scenario_summary', 'global_risk_brief']),
  subject_symbol: z.string().min(1, 'Symbol is required'),
  exchange: z.enum(['NSE', 'BSE', 'NASDAQ', 'SNP']),
  analysis_period: z.enum(['1M', '3M', '6M', '1Y']),
});

type ReportForm = z.infer<typeof reportSchema>;

export function RiskReportsPage() {
  const { addToast } = useAppContext();
  const { isAuthenticated } = useAuth();
  const { data: reportsData } = useRiskReports();
  const createReport = useCreateRiskReport();
  const generateReport = useGenerateRiskReport();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [selectedReport, setSelectedReport] = React.useState<RiskReportRecord | null>(null);
  const [generatedDossier, setGeneratedDossier] = React.useState<GeneratedReportResponse | null>(null);

  const form = useForm<ReportForm>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      title: '',
      report_type: 'stock_research',
      subject_symbol: 'INFY',
      exchange: 'NSE',
      analysis_period: '3M',
    },
  });

  const rows = reportsData?.items ?? [];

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

  const handleGenerate = async (values: ReportForm) => {
    try {
      const res = await generateReport.mutateAsync({
        title: values.title?.trim() || undefined,
        report_type: values.report_type,
        subject_symbol: values.subject_symbol.toUpperCase(),
        exchange: values.exchange,
        analysis_period: values.analysis_period,
        include_ai: true,
      });
      setGeneratedDossier(res);
      setCreateOpen(false);
      addToast({
        title: res.ai_generated ? 'AI & Quantitative Report Ready' : 'Quantitative Report Ready (AI Unavailable)',
        description: res.ai_generated
          ? 'Generated with OpenAI analysis and quantitative calculations.'
          : res.ai_error?.message || 'Quantitative metrics preserved; AI synthesis unavailable.',
        variant: res.ai_generated ? 'success' : 'warning',
      });
    } catch (err) {
      addToast({
        title: 'Report generation failed',
        description: err instanceof Error ? err.message : 'Unable to generate report',
        variant: 'error',
      });
    }
  };

  const handleSaveManual = async (values: ReportForm) => {
    if (!isAuthenticated) {
      addToast({ title: 'Sign in required to persist reports in Supabase', variant: 'warning' });
      return;
    }
    await createReport.mutateAsync({
      title: values.title?.trim() || `${values.subject_symbol}.${values.exchange} Risk Brief`,
      report_type: values.report_type,
      subject_symbol: values.subject_symbol.toUpperCase(),
      analysis_period: values.analysis_period,
    });
    setCreateOpen(false);
    addToast({ title: 'Report saved to Supabase', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risk Reports"
        description="Deterministic quantitative dossiers combined with optional OpenAI commentary (persisted to Supabase when signed in)."
        badge={
          <Badge variant={isAuthenticated ? 'positive' : 'neutral'}>
            {isAuthenticated ? 'Supabase Sync Active' : 'Sign in to Persist Reports'}
          </Badge>
        }
        actions={
          <Button size="sm" leftIcon={<Sparkles className="h-3.5 w-3.5" />} onClick={() => setCreateOpen(true)}>
            Generate Report
          </Button>
        }
      />

      {generatedDossier && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF1] pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-[#172033]">{generatedDossier.title}</h3>
                <Badge variant={generatedDossier.ai_generated ? 'positive' : 'warning'}>
                  {generatedDossier.ai_generated ? 'AI + Quantitative' : 'Quantitative Only (AI Unavailable)'}
                </Badge>
              </div>
              <p className="text-xs text-[#64748B]">
                Generated {new Date(generatedDossier.generated_at).toLocaleString()}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={() => {
                const blob = new Blob([JSON.stringify(generatedDossier, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${generatedDossier.subject_symbol}-risk-report.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Export JSON
            </Button>
          </div>

          {!generatedDossier.ai_generated && generatedDossier.ai_error && (
            <ErrorState
              title="AI commentary unavailable — deterministic metrics preserved below"
              message={`${generatedDossier.ai_error.code}: ${generatedDossier.ai_error.message}`}
              onRetry={
                generatedDossier.ai_error.retryable
                  ? () =>
                      void generateReport.mutateAsync({
                        title: generatedDossier.title,
                        report_type: generatedDossier.report_type,
                        subject_symbol: generatedDossier.subject_symbol,
                        exchange: generatedDossier.exchange,
                        analysis_period: generatedDossier.analysis_period,
                        include_ai: true,
                      }).then(setGeneratedDossier)
                  : undefined
              }
            />
          )}

          <p className="text-xs text-[#475569] leading-relaxed">{generatedDossier.executive_summary}</p>

          {generatedDossier.quantitative_metrics.available && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
                <p className="text-[#64748B]">Latest Price</p>
                <p className="rv-tabular mt-1 font-bold text-[#172033]">
                  {generatedDossier.quantitative_metrics.latest_price ?? '—'}
                </p>
              </div>
              <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
                <p className="text-[#64748B]">Period Return</p>
                <p className="rv-tabular mt-1 font-bold text-[#172033]">
                  {generatedDossier.quantitative_metrics.performance?.total_return_percent ?? '—'}%
                </p>
              </div>
              <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
                <p className="text-[#64748B]">Volatility (Ann.)</p>
                <p className="rv-tabular mt-1 font-bold text-[#172033]">
                  {generatedDossier.quantitative_metrics.volatility?.annualized_volatility_percent ?? '—'}%
                </p>
              </div>
              <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3">
                <p className="text-[#64748B]">Max Drawdown</p>
                <p className="rv-tabular mt-1 font-bold text-[#DC2626]">
                  {generatedDossier.quantitative_metrics.drawdown?.max_drawdown_percent ?? '—'}%
                </p>
              </div>
            </div>
          )}
        </Card>
      )}

      <Card className="space-y-4">
        <SectionHeader title="Saved Reports" subtitle="User-scoped PostgreSQL report archive" />
        {rows.length > 0 ? (
          <DataTable
            columns={columns}
            data={rows}
            rowKey={(r) => r.id}
            onRowClick={setSelectedReport}
            pageSize={6}
          />
        ) : (
          <EmptyState
            title="No saved reports yet"
            description="Click Generate Report above to compute a quantitative risk dossier (and sign in to persist reports to Supabase)."
            action={
              <Button size="sm" leftIcon={<FilePlus2 className="h-3.5 w-3.5" />} onClick={() => setCreateOpen(true)}>
                Generate Report
              </Button>
            }
          />
        )}
      </Card>

      <Modal
        open={Boolean(selectedReport)}
        onOpenChange={(o) => !o && setSelectedReport(null)}
        title={selectedReport?.title || ''}
        description={`${selectedReport?.subject_symbol || 'Portfolio'} • ${selectedReport?.analysis_period || ''}`}
      >
        <p className="text-xs text-[#475569] leading-relaxed">
          {selectedReport?.executive_summary || 'No summary text recorded.'}
        </p>
      </Modal>

      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Generate Risk Report"
        description="Computes real quantitative metrics and attaches OpenAI synthesis if provider quota is available."
      >
        <form onSubmit={form.handleSubmit(handleGenerate)} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">Report Title (Optional)</label>
            <input
              {...form.register('title')}
              placeholder="e.g., Infosys Quantitative & Risk Briefing"
              className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Symbol</label>
              <input
                {...form.register('subject_symbol')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Exchange</label>
              <select
                {...form.register('exchange')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              >
                <option value="NSE">NSE</option>
                <option value="BSE">BSE</option>
                <option value="NASDAQ">NASDAQ</option>
                <option value="SNP">SNP</option>
              </select>
            </div>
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
              <label className="block text-xs font-semibold text-[#172033] mb-1">Horizon</label>
              <select
                {...form.register('analysis_period')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
              >
                <option value="1M">1M</option>
                <option value="3M">3M</option>
                <option value="6M">6M</option>
                <option value="1Y">1Y</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            {isAuthenticated && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                isLoading={createReport.isPending}
                onClick={form.handleSubmit(handleSaveManual)}
              >
                Save Draft Only
              </Button>
            )}
            <Button type="submit" size="sm" isLoading={generateReport.isPending}>
              Generate Now
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

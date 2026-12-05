import * as React from 'react';
import { ArrowRight, CheckCircle2, Layers, ShieldAlert } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  ProgressBar,
  RiskBadge,
  SectionHeader,
  Tabs,
} from '@/components/common';
import { useAppContext } from '@/contexts/AppContext';
import type { NavItem, RiskLevel } from '@/types';

export interface ModuleFoundationViewProps {
  module: NavItem;
  categoryTitle: string;
  capabilities: string[];
  plannedMetrics: { label: string; target: string; level?: RiskLevel }[];
  dataDependencies: string[];
}

export function ModuleFoundationView({
  module,
  categoryTitle,
  capabilities,
  plannedMetrics,
  dataDependencies,
}: ModuleFoundationViewProps) {
  const { market, currency, addToast } = useAppContext();
  const [activeTab, setActiveTab] = React.useState('overview');
  const [previewLoading, setPreviewLoading] = React.useState(false);

  const handleToggleSkeleton = () => {
    setPreviewLoading(true);
    window.setTimeout(() => {
      setPreviewLoading(false);
      addToast({
        title: `${module.label} workspace ready`,
        description: `Scoped to ${market} market in ${currency}. Implementation scheduled for Phase ${module.phase}.`,
        variant: 'info',
      });
    }, 650);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={module.label}
        description={module.description}
        badge={
          <div className="flex items-center gap-2">
            <Badge variant="primary">{categoryTitle}</Badge>
            <Badge variant="neutral">Phase {module.phase} Target</Badge>
          </div>
        }
        meta={`Scope: ${market} • Display Currency: ${currency} • Status: Phase 1 Foundation Shell`}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleSkeleton}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          >
            Preview Loading State
          </Button>
        }
      />

      <Tabs
        activeId={activeTab}
        onChange={setActiveTab}
        items={[
          { id: 'overview', label: 'Module Blueprint' },
          { id: 'metrics', label: 'Planned Indicators', count: plannedMetrics.length },
          { id: 'data', label: 'Data & API Readiness', count: dataDependencies.length },
        ]}
      />

      {previewLoading ? (
        <LoadingState variant="cards" rows={3} />
      ) : activeTab === 'overview' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2 space-y-4">
            <SectionHeader
              title="Core Module Capabilities"
              subtitle={`Structured scope for ${module.label} inside RiskVision AI`}
              action={<Badge variant="cyan">Foundation Ready</Badge>}
            />
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {capabilities.map((cap) => (
                <li
                  key={cap}
                  className="flex items-start gap-2.5 rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3 text-xs text-[#172033]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">{cap}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="space-y-4">
            <SectionHeader
              title="Phase Delivery Progress"
              subtitle="Incremental rollout tracker"
            />
            <div className="space-y-3">
              <ProgressBar
                label="UI Shell & Navigation"
                value={100}
                valueLabel="100%"
                tone="positive"
              />
              <ProgressBar
                label="Backend API Contract"
                value={35}
                valueLabel={`Phase ${module.phase}`}
                tone="primary"
              />
              <ProgressBar
                label="Live Data & Calculations"
                value={0}
                valueLabel="Pending"
                tone="cyan"
              />
            </div>
            <div className="rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] p-3 text-xs text-[#64748B] leading-relaxed">
              This route is connected to the global shell, responsive grid, and error boundaries.
              Quantitative engines and live data connectors will activate in Phase {module.phase}.
            </div>
          </Card>
        </div>
      ) : activeTab === 'metrics' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {plannedMetrics.map((metric) => (
            <Card key={metric.label} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">
                  {metric.label}
                </span>
                {metric.level ? (
                  <RiskBadge level={metric.level} />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                )}
              </div>
              <p className="text-base font-bold text-[#172033]">{metric.target}</p>
              <p className="text-xs text-[#94A3B8]">
                Scheduled calculation metric • Phase {module.phase}
              </p>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="Backend Integrations Pending Subsequent Phases"
          description={`Planned dependencies: ${dataDependencies.join(' • ')}.`}
        />
      )}
    </div>
  );
}

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { FolderPlus, Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Modal,
  PageHeader,
  RiskBadge,
  SectionHeader,
  SelectDropdown,
  type DataTableColumn,
} from '@/components/common';
import { SAMPLE_STOCKS } from '@/data/mockMarketData';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  useAddWatchlistItem,
  useCreateWatchlist,
  useDeleteWatchlistItem,
  useWatchlistItems,
  useWatchlists,
} from '@/hooks/useRiskVisionApi';
import type { WatchlistItemRecord } from '@/types';

const wlSchema = z.object({
  name: z.string().min(2, 'Watchlist name is required'),
});

const itemSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required').max(16),
  exchange: z.string().min(1),
  risk_threshold: z.coerce.number().min(0).max(100),
  notes: z.string().optional(),
});

export function WatchlistPage() {
  const navigate = useNavigate();
  const { addToast } = useAppContext();
  const { isAuthenticated } = useAuth();
  const { data: watchlistsData } = useWatchlists();
  const watchlists = watchlistsData?.items ?? [];

  const [selectedWlId, setSelectedWlId] = React.useState('');
  React.useEffect(() => {
    if (!selectedWlId && watchlists.length > 0) {
      setSelectedWlId(watchlists[0].id);
    }
  }, [watchlists, selectedWlId]);

  const activeWlId = selectedWlId || null;
  const { data: itemsData } = useWatchlistItems(activeWlId);
  const createWatchlist = useCreateWatchlist();
  const addItem = useAddWatchlistItem(activeWlId);
  const deleteItem = useDeleteWatchlistItem(activeWlId);

  const [wlModalOpen, setWlModalOpen] = React.useState(false);
  const [itemModalOpen, setItemModalOpen] = React.useState(false);

  const wlForm = useForm<z.infer<typeof wlSchema>>({
    resolver: zodResolver(wlSchema),
    defaultValues: { name: '' },
  });
  const itemForm = useForm<z.infer<typeof itemSchema>>({
    resolver: zodResolver(itemSchema),
    defaultValues: { symbol: 'INFY', exchange: 'NSE', risk_threshold: 50, notes: '' },
  });

  const liveRows = itemsData?.items ?? [];
  const usingLive = isAuthenticated && Boolean(activeWlId) && liveRows.length > 0;
  const rows: (WatchlistItemRecord & { riskScore: number })[] = usingLive
    ? liveRows.map((it) => ({ ...it, riskScore: Number(it.risk_threshold ?? 45) }))
    : SAMPLE_STOCKS.slice(0, 4).map((s, i) => ({
        id: `prev-wl-${i}`,
        watchlist_id: 'preview',
        symbol: s.symbol,
        exchange: s.exchange,
        target_price: s.price * 1.08,
        risk_threshold: s.riskScore,
        notes: s.stabilityClass,
        riskScore: s.riskScore,
      }));

  const columns: DataTableColumn<(typeof rows)[number]>[] = [
    {
      key: 'symbol',
      header: 'Symbol',
      sortable: true,
      sortValue: (r) => r.symbol,
      render: (r) => (
        <span className="font-semibold text-[#172033]">
          {r.symbol}.{r.exchange}
        </span>
      ),
    },
    {
      key: 'threshold',
      header: 'Risk Threshold',
      align: 'right',
      render: (r) => <span className="rv-tabular">{r.risk_threshold ?? '—'} / 100</span>,
    },
    { key: 'notes', header: 'Notes', render: (r) => <span className="text-xs text-[#64748B]">{r.notes || '—'}</span> },
    {
      key: 'risk',
      header: 'Status',
      align: 'right',
      render: (r) => <RiskBadge level={r.riskScore > 60 ? 'elevated' : r.riskScore > 30 ? 'moderate' : 'low'} />,
    },
    {
      key: 'actions',
      header: 'Remove',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          aria-label={`Remove ${r.symbol}`}
          onClick={async (e) => {
            e.stopPropagation();
            if (!usingLive) {
              addToast({
                title: 'Preview item',
                description: 'Sign in and create a watchlist to manage live items.',
                variant: 'info',
              });
              return;
            }
            await deleteItem.mutateAsync(r.id);
            addToast({ title: `Removed ${r.symbol}`, variant: 'success' });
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
        title="Watchlist"
        description="Monitor selected equities, custom risk thresholds, and jump directly into stock analysis."
        badge={usingLive ? <Badge variant="positive">Synced with Supabase</Badge> : <Badge variant="warning">Preview Watchlist</Badge>}
        actions={
          <>
            {watchlists.length > 0 && (
              <SelectDropdown
                ariaLabel="Select watchlist"
                size="sm"
                options={watchlists.map((w) => ({ label: w.name, value: w.id }))}
                value={selectedWlId}
                onChange={setSelectedWlId}
              />
            )}
            <Button variant="outline" size="sm" leftIcon={<FolderPlus className="h-3.5 w-3.5" />} onClick={() => setWlModalOpen(true)}>
              New Watchlist
            </Button>
            <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setItemModalOpen(true)}>
              Add Symbol
            </Button>
          </>
        }
      />

      <Card className="space-y-4">
        <SectionHeader title="Tracked Securities" subtitle="Click any row to open Stock Analysis" />
        <DataTable
          columns={columns}
          data={rows}
          rowKey={(r) => r.id}
          onRowClick={(r) => navigate(`/stocks?symbol=${r.symbol}`)}
        />
      </Card>

      <Modal open={wlModalOpen} onOpenChange={setWlModalOpen} title="Create Watchlist">
        <form
          onSubmit={wlForm.handleSubmit(async (values) => {
            if (!isAuthenticated) {
              addToast({ title: 'Sign in required', variant: 'warning' });
              return;
            }
            const res = await createWatchlist.mutateAsync(values);
            setSelectedWlId(res.data.id);
            setWlModalOpen(false);
            wlForm.reset();
            addToast({ title: `Watchlist "${res.data.name}" created`, variant: 'success' });
          })}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">Watchlist Name</label>
            <input
              {...wlForm.register('name')}
              placeholder="e.g., Large Cap IT"
              className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setWlModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={createWatchlist.isPending}>Create</Button>
          </div>
        </form>
      </Modal>

      <Modal open={itemModalOpen} onOpenChange={setItemModalOpen} title="Add Symbol to Watchlist">
        <form
          onSubmit={itemForm.handleSubmit(async (values) => {
            if (!isAuthenticated || !activeWlId) {
              addToast({ title: 'Sign in & create a watchlist first', variant: 'warning' });
              return;
            }
            await addItem.mutateAsync(values);
            setItemModalOpen(false);
            itemForm.reset();
            addToast({ title: `Added ${values.symbol}`, variant: 'success' });
          })}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Symbol</label>
              <input {...itemForm.register('symbol')} className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">Exchange</label>
              <input {...itemForm.register('exchange')} className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">Risk Threshold (0–100)</label>
            <input type="number" {...itemForm.register('risk_threshold')} className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] px-3 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setItemModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={addItem.isPending}>Add Symbol</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

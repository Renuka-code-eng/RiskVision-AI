import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataFreshnessBanner,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
  NewsCard,
  PageHeader,
  RiskBadge,
  SearchInput,
  SectionHeader,
  SelectDropdown,
} from '@/components/common';
import { AiInsightCard, SourceCitationCard } from '@/components/ai';
import {
  useGenerateDomainAiInsight,
  useNewsFeed,
  type DomainInsightResponse,
} from '@/hooks/useRiskVisionApi';
import type { NewsItem } from '@/types';

export function GlobalNewsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState('all');
  const [country, setCountry] = React.useState('all');
  const [sentiment, setSentiment] = React.useState('all');
  const [aiNewsInsight, setAiNewsInsight] = React.useState<DomainInsightResponse | null>(null);

  const newsAiMutation = useGenerateDomainAiInsight();

  const handleAnalyzeNews = async () => {
    const res = await newsAiMutation.mutateAsync({
      endpoint: 'news-impact',
      payload: {
        query: search || null,
        category: category !== 'all' ? category : null,
      },
    });
    setAiNewsInsight(res);
  };

  const { data, isLoading, isError, refetch } = useNewsFeed({
    q: search || undefined,
    category,
    country,
  });

  const newsItems: NewsItem[] = React.useMemo(() => {
    const raw = data?.items ?? [];
    return raw
      .filter((r) => sentiment === 'all' || r.sentiment === sentiment)
      .map((r) => ({
        id: r.external_id,
        title: r.title,
        summary: r.summary || '',
        category: (r.category as NewsItem['category']) || 'market',
        publisher: r.publisher,
        sourceUrl: r.source_url,
        country: r.country,
        sentiment: r.sentiment,
        impactLevel:
          r.sentiment === 'negative' ? 'high' : r.sentiment === 'mixed' ? 'elevated' : 'moderate',
        relatedSymbols: r.related_symbols,
        publishedAt: r.published_at,
        aiImpactNote: `${r.provider_name} • Retrieved ${new Date(r.retrieved_at).toLocaleString()}`,
      }));
  }, [data?.items, sentiment]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Global News & Event Intelligence"
        description="Normalized financial and global news feed with source links, category/country/sentiment filtering, and freshness attribution."
        badge={<Badge variant={data ? 'positive' : 'warning'}>Backend News Feed Connected</Badge>}
      />

      <DataFreshnessBanner
        freshness={data?.freshness as Record<string, unknown>}
        warnings={data?.warnings}
      />

      <FilterBar>
        <div className="w-full sm:w-64">
          <SearchInput value={search} onChange={setSearch} placeholder="Search headlines or tickers..." />
        </div>
        <SelectDropdown
          ariaLabel="Category filter"
          size="sm"
          value={category}
          onChange={setCategory}
          options={[
            { label: 'All Categories', value: 'all' },
            { label: 'Financial Markets', value: 'financial_markets' },
            { label: 'Corporate', value: 'corporate' },
            { label: 'Economy', value: 'economy' },
            { label: 'Politics', value: 'politics' },
            { label: 'Geopolitics', value: 'geopolitics' },
            { label: 'Climate', value: 'climate' },
            { label: 'Technology', value: 'technology' },
            { label: 'Regulations', value: 'regulations' },
          ]}
        />
        <SelectDropdown
          ariaLabel="Country filter"
          size="sm"
          value={country}
          onChange={setCountry}
          options={[
            { label: 'All Countries', value: 'all' },
            { label: 'India', value: 'India' },
            { label: 'United States', value: 'United States' },
            { label: 'Global', value: 'Global' },
          ]}
        />
        <SelectDropdown
          ariaLabel="Sentiment filter"
          size="sm"
          value={sentiment}
          onChange={setSentiment}
          options={[
            { label: 'All Sentiments', value: 'all' },
            { label: 'Positive', value: 'positive' },
            { label: 'Neutral', value: 'neutral' },
            { label: 'Negative', value: 'negative' },
            { label: 'Mixed', value: 'mixed' },
          ]}
        />
      </FilterBar>

      {isError && (
        <ErrorState
          title="News provider feed unavailable"
          message="Could not fetch normalized news from /api/v1/news/feed."
          onRetry={() => void refetch()}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-4">
          {isLoading ? (
            <LoadingState variant="cards" rows={3} />
          ) : newsItems.length > 0 ? (
            newsItems.map((item) => (
              <NewsCard
                key={item.id}
                item={item}
                onSelectSymbol={(sym) => navigate(`/stocks?symbol=${sym}`)}
              />
            ))
          ) : (
            <EmptyState
              title="No matching news items"
              description="Clear one or more filters to view all normalized news and risk events."
            />
          )}
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="space-y-3">
            <Button
              type="button"
              size="sm"
              className="w-full"
              isLoading={newsAiMutation.isPending}
              onClick={() => void handleAnalyzeNews()}
            >
              <Sparkles className="h-3.5 w-3.5 mr-1.5" />
              {aiNewsInsight ? 'Refresh AI News Impact Analysis' : 'Analyze News Sentiment & Impact'}
            </Button>

            {newsAiMutation.isError && (
              <ErrorState
                title="AI news synthesis failed"
                message={
                  newsAiMutation.error instanceof Error
                    ? newsAiMutation.error.message
                    : 'OpenAI news analysis unavailable.'
                }
                onRetry={() => void handleAnalyzeNews()}
              />
            )}

            <AiInsightCard
              title="AI News Impact Synthesis"
              badgeLabel={aiNewsInsight ? `${aiNewsInsight.model_name}` : 'OpenAI News RAG'}
              subtitle={
                aiNewsInsight
                  ? `${aiNewsInsight.insight.confidence_level.toUpperCase()} Confidence`
                  : 'Separated sentiment & operational impact'
              }
              summary={
                aiNewsInsight
                  ? `${aiNewsInsight.insight.executive_summary} ${aiNewsInsight.insight.financial_implications}`
                  : 'Click "Analyze News Sentiment & Impact" to synthesize retrieved headlines with OpenAI while keeping facts separated from interpretation.'
              }
              facts={aiNewsInsight?.insight.factual_observations.slice(0, 4)}
              uncertaintyNote={
                aiNewsInsight
                  ? aiNewsInsight.insight.uncertainty_disclosure
                  : 'Sentiment polarity and financial impact are separated.'
              }
            />

            {aiNewsInsight && aiNewsInsight.source_citations.length > 0 && (
              <Card className="space-y-2">
                <SectionHeader title="Attached Citations" subtitle="Retrieved articles" />
                {aiNewsInsight.source_citations.slice(0, 3).map((c, idx) => (
                  <SourceCitationCard
                    key={`${c.title}-${idx}`}
                    title={c.title}
                    sourceType={c.source_type}
                    publisher={c.publisher}
                    timestamp={c.published_at || c.retrieved_at}
                    url={c.source_url || undefined}
                  />
                ))}
              </Card>
            )}
          </div>

          <Card className="space-y-3">
            <SectionHeader title="Event Timeline" subtitle="Chronological feed" />
            <div className="space-y-3 border-l-2 border-[#E5EAF1] pl-3.5">
              {newsItems.map((n) => (
                <div key={`tl-${n.id}`} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-[#94A3B8]">
                      {new Date(n.publishedAt).toLocaleDateString()}
                    </span>
                    <RiskBadge level={n.impactLevel} />
                  </div>
                  <p className="text-xs font-semibold text-[#172033] leading-snug">{n.title}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

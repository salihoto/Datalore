import {
  Activity,
  BadgeCheck,
  CheckCircle2,
  CircleDashed,
  Crosshair,
  Database,
  Fingerprint,
  HeartPulse,
  Layers,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import {
  DqFilters,
  fetchCountOfIncidentStatusTypeByDays,
  fetchEntityCoveredWithDQ,
  fetchIncidentTimeMetrics,
  fetchTestCaseStatusMetricsByDays,
  fetchTestCaseSummary,
  fetchTestCaseSummaryByDimension,
  fetchTestCaseSummaryByNoDimension,
  fetchTotalEntityCount,
  reportSingleValue,
  reportToDimensionMap,
  reportToMap,
  reportToTrend,
  TrendPoint,
} from './api';
import { AreaTrendChart, ChartLegend, DonutChart, PieSlice } from './charts';
import {
  DashboardFilterBar,
  DashboardFilterSelections,
  EMPTY_SELECTIONS,
} from './filter-bar';
import { STATUS_COLORS } from './status';

const COLOR_SUCCESS = '#48ca9e';
const COLOR_FAILED = '#f24822';
const COLOR_ABORTED = '#ffbe0e';
const COLOR_BLUE = '#3ca2f4';

const DIMENSIONS: { key: string; label: string; icon: typeof Crosshair; color: string }[] = [
  { key: 'Accuracy', label: 'Accuracy', icon: Crosshair, color: '#3ca2f4' },
  { key: 'Completeness', label: 'Completeness', icon: CheckCircle2, color: '#3ca2f4' },
  { key: 'Consistency', label: 'Consistency', icon: RefreshCw, color: '#f59e0b' },
  { key: 'Integrity', label: 'Integrity', icon: ShieldCheck, color: '#f24822' },
  { key: 'SQL', label: 'SQL', icon: Database, color: '#3ca2f4' },
  { key: 'Uniqueness', label: 'Uniqueness', icon: Fingerprint, color: '#8b5cf6' },
  { key: 'Validity', label: 'Validity', icon: BadgeCheck, color: '#48ca9e' },
  { key: 'NoDimension', label: 'No Dimension', icon: CircleDashed, color: '#3ca2f4' },
];

interface DashboardData {
  covered: number;
  totalEntities: number;
  unhealthy: number;
  statusSummary: Record<string, number>;
  dimensions: Record<string, Record<string, number>>;
  successTrend: TrendPoint[];
  abortedTrend: TrendPoint[];
  failedTrend: TrendPoint[];
  openIncidents: TrendPoint[];
  resolvedIncidents: TrendPoint[];
  responseTime: TrendPoint[];
  resolutionTime: TrendPoint[];
}

function lower(s: string) {
  return s.toLowerCase();
}

function humanizeMs(ms: number): string {
  if (!ms || ms <= 0) return '--';
  const sec = ms / 1000;
  if (sec < 60) return `${Math.round(sec)}s`;
  const min = sec / 60;
  if (min < 60) return `${Math.round(min)}m`;
  const hr = min / 60;
  if (hr < 24) return `${hr.toFixed(1)}h`;

  return `${(hr / 24).toFixed(1)}d`;
}

function avgOf(trend: TrendPoint[]): number {
  const vals = trend.filter((p) => p.value > 0);
  if (!vals.length) return 0;

  return vals.reduce((s, p) => s + p.value, 0) / vals.length;
}

function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          {subtitle ? (
            <p className="text-muted-foreground text-xs">{subtitle}</p>
          ) : null}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function DonutCard({
  title,
  icon,
  iconColor,
  data,
  centerValue,
  centerLabel,
  onSliceClick,
}: {
  title: string;
  icon: React.ReactNode;
  iconColor: string;
  data: PieSlice[];
  centerValue: number | string;
  centerLabel?: string;
  onSliceClick?: (s: PieSlice) => void;
}) {
  return (
    <div className="bg-muted/40 flex flex-col gap-2 rounded-xl p-5">
      <div className="flex items-center justify-center gap-2">
        <span
          className="flex size-7 items-center justify-center rounded-full"
          style={{ backgroundColor: `${iconColor}1f`, color: iconColor }}>
          {icon}
        </span>
        <span className="text-sm font-medium">{title}</span>
      </div>
      <DonutChart
        centerLabel={centerLabel}
        centerValue={centerValue}
        data={data}
        onSliceClick={onSliceClick}
      />
      <ChartLegend data={data} />
    </div>
  );
}

function AreaStatCard({
  title,
  value,
  trend,
  color,
  icon,
  valueFormatter,
  onClick,
}: {
  title: string;
  value: string | number;
  trend: TrendPoint[];
  color: string;
  icon?: React.ReactNode;
  valueFormatter?: (v: number) => string;
  onClick?: () => void;
}) {
  return (
    <button
      className={cn(
        'bg-muted/40 flex flex-col gap-1 rounded-xl p-4 text-left',
        onClick && 'hover:bg-muted/70 transition-colors'
      )}
      disabled={!onClick}
      onClick={onClick}
      type="button">
      <div className="flex items-center justify-between">
        <span className="text-foreground text-sm font-medium">{title}</span>
        {icon}
      </div>
      <span className="text-foreground text-2xl font-semibold tabular-nums">
        {value}
      </span>
      <AreaTrendChart color={color} data={trend} valueFormatter={valueFormatter} />
    </button>
  );
}

const DIMENSION_BADGES: { key: string; cls: string; label: string }[] = [
  {
    key: 'success',
    label: 'Success',
    cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400',
  },
  {
    key: 'failed',
    label: 'Failed',
    cls: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-400',
  },
  {
    key: 'aborted',
    label: 'Aborted',
    cls: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400',
  },
];

function DimensionCard({
  label,
  icon,
  counts,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  counts: Record<string, number>;
  onClick?: () => void;
}) {
  const total =
    (counts.success ?? 0) + (counts.failed ?? 0) + (counts.aborted ?? 0);

  return (
    <button
      className="bg-muted/40 hover:bg-muted/70 flex flex-col gap-3 rounded-xl p-4 text-left transition-colors"
      onClick={onClick}
      type="button">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-foreground text-sm font-semibold">{label}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-foreground text-2xl font-semibold tabular-nums">
          {total}
        </span>
        <div className="flex items-center gap-1.5">
          {DIMENSION_BADGES.map((b) => (
            <span
              className={cn(
                'min-w-7 rounded-md px-1.5 py-0.5 text-center text-xs font-medium tabular-nums ring-1 ring-inset',
                b.cls
              )}
              key={b.key}
              title={b.label}>
              {counts[b.key] ?? 0}
            </span>
          ))}
        </div>
      </div>
    </button>
  );
}

function selectionsToFilters(sel: DashboardFilterSelections): DqFilters {
  const tags = [...sel.tag, ...sel.glossaryTerm].map((o) => o.key);
  const tier = sel.tier.map((o) => o.key);
  const certification = sel.certification.map((o) => o.key);
  const dataProductFqns = sel.dataProduct.map((o) => o.key);

  return {
    ownerFqn: sel.owner[0]?.key,
    tags: tags.length ? tags : undefined,
    tier: tier.length ? tier : undefined,
    certification: certification.length ? certification : undefined,
    dataProductFqns: dataProductFqns.length ? dataProductFqns : undefined,
  };
}

export function DashboardTab() {
  const navigate = useNavigate();
  const [days, setDays] = useState(30);
  const [selections, setSelections] = useState<DashboardFilterSelections>(EMPTY_SELECTIONS);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const range = useMemo(() => {
    const endTs = Date.now();
    const startTs = endTs - days * 86400000;

    return { startTs, endTs };
  }, [days]);

  const assetFilters = useMemo(() => selectionsToFilters(selections), [selections]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const filters: DqFilters = {
        ...assetFilters,
        startTs: range.startTs,
        endTs: range.endTs,
      };
      const noTimeFilters: DqFilters = assetFilters;
      try {
        const [
          coveredR,
          totalR,
          unhealthyR,
          summaryR,
          dimR,
          noDimR,
          succR,
          abortR,
          failR,
          openR,
          resolvedR,
          respR,
          resolR,
        ] = await Promise.all([
          fetchEntityCoveredWithDQ(noTimeFilters),
          fetchTotalEntityCount(noTimeFilters),
          fetchEntityCoveredWithDQ(noTimeFilters, true),
          fetchTestCaseSummary(noTimeFilters),
          fetchTestCaseSummaryByDimension(noTimeFilters),
          fetchTestCaseSummaryByNoDimension(noTimeFilters),
          fetchTestCaseStatusMetricsByDays('Success', filters),
          fetchTestCaseStatusMetricsByDays('Aborted', filters),
          fetchTestCaseStatusMetricsByDays('Failed', filters),
          fetchCountOfIncidentStatusTypeByDays('New', filters),
          fetchCountOfIncidentStatusTypeByDays('Resolved', filters),
          fetchIncidentTimeMetrics('timeToResponse', filters),
          fetchIncidentTimeMetrics('timeToResolution', filters),
        ]);
        if (cancelled) return;
        setData({
          covered: reportSingleValue(coveredR),
          totalEntities: reportSingleValue(totalR),
          unhealthy: reportSingleValue(unhealthyR),
          statusSummary: reportToMap(summaryR, 'testCaseResult.testCaseStatus'),
          dimensions: {
            ...reportToDimensionMap(dimR),
            NoDimension: reportToMap(noDimR, 'testCaseResult.testCaseStatus'),
          },
          successTrend: reportToTrend(succR),
          abortedTrend: reportToTrend(abortR),
          failedTrend: reportToTrend(failR),
          openIncidents: reportToTrend(openR),
          resolvedIncidents: reportToTrend(resolvedR),
          responseTime: reportToTrend(respR),
          resolutionTime: reportToTrend(resolR),
        });
      } catch {
        if (!cancelled) setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, [range.startTs, range.endTs, assetFilters]);

  const goToTestCases = (params: Record<string, string>) => {
    const sp = new URLSearchParams(params);

    return () => navigate(`/data-quality/test-cases?${sp.toString()}`);
  };

  const filterBar = (
    <DashboardFilterBar
      days={days}
      endTs={range.endTs}
      onDaysChange={setDays}
      onSelectionsChange={setSelections}
      selections={selections}
      startTs={range.startTs}
    />
  );

  if (loading && !data) {
    return (
      <div className="flex flex-col gap-4" data-testid="dq-dashboard">
        {filterBar}
        {Array.from({ length: 3 }).map((_, i) => (
          <div className="bg-muted/40 h-48 animate-pulse rounded-xl" key={i} />
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col gap-4" data-testid="dq-dashboard">
        {filterBar}
        <div className="text-muted-foreground py-12 text-center text-sm">
          Could not load data quality metrics.
        </div>
      </div>
    );
  }

  const s = (k: string) => data.statusSummary[lower(k)] ?? data.statusSummary[k] ?? 0;
  const successCount = s('success');
  const failedCount = s('failed');
  const abortedCount = s('aborted');
  const totalTests = successCount + failedCount + abortedCount;
  const notCovered = Math.max(data.totalEntities - data.covered, 0);
  const healthy = Math.max(data.covered - data.unhealthy, 0);

  const coverageData: PieSlice[] = [
    { name: 'Covered', value: data.covered, color: COLOR_SUCCESS },
    { name: 'Not Covered', value: notCovered, color: COLOR_FAILED },
  ];
  const healthData: PieSlice[] = [
    { name: 'Healthy', value: healthy, color: COLOR_SUCCESS },
    { name: 'Unhealthy', value: data.unhealthy, color: COLOR_FAILED },
  ];
  const resultData: PieSlice[] = [
    { name: 'Success', value: successCount, color: STATUS_COLORS.Success },
    { name: 'Failed', value: failedCount, color: STATUS_COLORS.Failed },
    { name: 'Aborted', value: abortedCount, color: STATUS_COLORS.Aborted },
  ];

  return (
    <div className="flex flex-col gap-4" data-testid="dq-dashboard">
      {filterBar}

      <SectionCard
        subtitle="Track the coverage, quality, and test results of your data assets to monitor overall data health and identify areas for improvement."
        title="Data Health">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <DonutCard
            centerLabel="Tables"
            centerValue={data.totalEntities}
            data={coverageData}
            icon={<Layers className="size-4" />}
            iconColor={COLOR_BLUE}
            onSliceClick={(slice) =>
              navigate(slice.name === 'Covered' ? '/data-quality/test-suites' : '/explore')
            }
            title="Data Assets Coverage"
          />
          <DonutCard
            centerLabel="Entities"
            centerValue={data.covered}
            data={healthData}
            icon={<HeartPulse className="size-4" />}
            iconColor={COLOR_SUCCESS}
            title="Healthy Data Assets"
          />
          <DonutCard
            centerLabel="Tests"
            centerValue={totalTests}
            data={resultData}
            icon={<Activity className="size-4" />}
            iconColor={COLOR_BLUE}
            onSliceClick={(slice) =>
              goToTestCases({ testCaseStatus: slice.name })()
            }
            title="Test Case Results"
          />
        </div>
      </SectionCard>

      <SectionCard
        subtitle="Gain insights into key data quality dimensions—such as accuracy, consistency, and integrity—to assess the completeness and reliability of your data."
        title="Data Dimensions">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {DIMENSIONS.map((dim) => {
            const Icon = dim.icon;

            return (
              <DimensionCard
                counts={data.dimensions[dim.key] ?? {}}
                icon={<Icon className="size-4" style={{ color: dim.color }} />}
                key={dim.key}
                label={dim.label}
                onClick={goToTestCases({ dataQualityDimension: dim.key })}
              />
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        subtitle="Visualize the health of your data validation tests with a breakdown of success, failure, and aborted cases."
        title="Test Case Status">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <AreaStatCard
            color={COLOR_SUCCESS}
            icon={<CheckCircle2 className="size-4 text-emerald-500" />}
            onClick={goToTestCases({ testCaseStatus: 'Success' })}
            title="Success"
            trend={data.successTrend}
            value={data.successTrend.at(-1)?.value ?? 0}
          />
          <AreaStatCard
            color={COLOR_ABORTED}
            onClick={goToTestCases({ testCaseStatus: 'Aborted' })}
            title="Aborted"
            trend={data.abortedTrend}
            value={data.abortedTrend.at(-1)?.value ?? 0}
          />
          <AreaStatCard
            color={COLOR_FAILED}
            icon={<XCircle className="size-4 text-rose-500" />}
            onClick={goToTestCases({ testCaseStatus: 'Failed' })}
            title="Failed"
            trend={data.failedTrend}
            value={data.failedTrend.at(-1)?.value ?? 0}
          />
        </div>
      </SectionCard>

      <SectionCard
        subtitle="Track the volume, responsiveness, and resolution efficiency of data-related incidents to improve operational reliability."
        title="Incident Metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AreaStatCard
            color={COLOR_FAILED}
            onClick={() => navigate('/incident-manager')}
            title="Open Incidents"
            trend={data.openIncidents}
            value={data.openIncidents.reduce((s2, p) => s2 + p.value, 0)}
          />
          <AreaStatCard
            color={COLOR_SUCCESS}
            onClick={() => navigate('/incident-manager')}
            title="Resolved Incidents"
            trend={data.resolvedIncidents}
            value={data.resolvedIncidents.reduce((s2, p) => s2 + p.value, 0)}
          />
          <AreaStatCard
            color={COLOR_BLUE}
            title="Response Time"
            trend={data.responseTime}
            value={humanizeMs(avgOf(data.responseTime))}
            valueFormatter={humanizeMs}
          />
          <AreaStatCard
            color={COLOR_BLUE}
            title="Resolution Time"
            trend={data.resolutionTime}
            value={humanizeMs(avgOf(data.resolutionTime))}
            valueFormatter={humanizeMs}
          />
        </div>
      </SectionCard>
    </div>
  );
}

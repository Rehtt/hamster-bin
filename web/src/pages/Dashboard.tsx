import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { Package, Layers, Database, CircleDollarSign, ArrowDownToLine, ArrowUpFromLine, ArrowRight, Plus, ClipboardList, Sparkles } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { PageHeader } from '../components/ui/PageHeader';
import { PageState } from '../components/ui/PageState';
import { StockLogList } from '../components/inventory/StockLogList';
import { useResource } from '../hooks/useResource';
import { useListQuery } from '../hooks/useListQuery';
import type { ApiResponse, DashboardStats, StatsRange, StockLog } from '../types';
import { formatCents } from '../utils/price';

const ranges: { value: StatsRange; label: string }[] = [{ value: 'month', label: '本月' }, { value: 'quarter', label: '本季' }, { value: 'all', label: '全部' }];
const shortcuts = [
  { to: '/components', title: '元件库存', icon: Package },
  { to: '/pre-stocks', title: '采购待入库', icon: ClipboardList },
  { to: '/tasks', title: '解析任务', icon: Sparkles },
];

export default function Dashboard() {
  const { params, updateQuery } = useListQuery();
  const range = params.get('range') === 'quarter' || params.get('range') === 'all' ? params.get('range')! : 'month';
  const resource = useResource<ApiResponse<DashboardStats>>(`/stats?range=${range}`);
  const logs = useResource<ApiResponse<StockLog[]>>('/stock-logs?page=1&page_size=5');
  const stats = resource.data?.data;

  return <div className="space-y-5 sm:space-y-6">
    <PageHeader title="仪表盘" actions={<Link to="/components?new=1" className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"><Plus className="mr-2 size-4" />录入元件</Link>} />
    {resource.error && <div className="surface"><PageState error={resource.error} onRetry={resource.refresh} /></div>}
    <section aria-label="库存概况">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="section-title">库存概况</h2>
        <span className="text-xs text-muted-foreground">当前全部库存</span>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard title="元件种类" value={stats?.component_count} icon={Package} loading={resource.loading} unit="种" />
        <StatCard title="库存总量" value={stats?.total_stock} icon={Database} loading={resource.loading} unit="件" />
        <StatCard title="库存总价值" value={stats && (stats.inventory_value_cents === 0 ? '¥0.00' : formatCents(stats.inventory_value_cents))} icon={CircleDollarSign} loading={resource.loading} />
        <StatCard title="分类数量" value={stats?.category_count} icon={Layers} loading={resource.loading} unit="类" />
      </div>
    </section>
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-6">
      <section className="surface min-w-0">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-4 sm:px-5">
          <h2 className="section-title">最近库存流水</h2>
          <Link to="/logs" className="inline-flex shrink-0 items-center gap-1 text-sm text-primary hover:underline">查看全部<ArrowRight className="size-4" /></Link>
        </div>
        <PageState loading={logs.loading} error={logs.error} empty={!logs.data?.data.length} onRetry={logs.refresh} />
        {!logs.loading && !logs.error && <StockLogList logs={logs.data?.data || []} />}
      </section>
      <div className="min-w-0 space-y-5">
        <section aria-label="期间统计" className="surface p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="section-title">期间统计</h2>
            <div aria-label="统计范围" className="flex rounded-md bg-muted p-1">
              {ranges.map(option => <Button key={option.value} size="sm" variant="ghost" className={range === option.value ? 'h-8 bg-card px-2.5 shadow-xs hover:bg-card' : 'h-8 px-2.5 text-muted-foreground'} aria-pressed={range === option.value} onClick={() => updateQuery({ range: option.value })}>{option.label}</Button>)}
            </div>
          </div>
          <dl className="divide-y">
            <PeriodStat title="累计入库金额" value={stats && (stats.inbound_cost_cents === 0 ? '¥0.00' : formatCents(stats.inbound_cost_cents))} icon={CircleDollarSign} loading={resource.loading} />
            <PeriodStat title="入库数量" value={stats?.inbound_quantity} icon={ArrowDownToLine} loading={resource.loading} unit="件" />
            <PeriodStat title="出库数量" value={stats?.outbound_quantity} icon={ArrowUpFromLine} loading={resource.loading} unit="件" />
          </dl>
        </section>
        <section className="surface p-2">
          <h2 className="px-3 pb-2 pt-3 text-sm font-semibold">快捷入口</h2>
          {shortcuts.map(item => <Link key={item.to} to={item.to} className="flex min-h-11 items-center gap-3 rounded-md px-3 py-2.5 hover:bg-muted">
            <item.icon className="size-4 shrink-0 text-primary" />
            <span className="text-sm">{item.title}</span>
            <ArrowRight className="ml-auto size-4 text-muted-foreground" />
          </Link>)}
        </section>
      </div>
    </div>
  </div>;
}

function StatCard({ title, value, icon: Icon, loading, unit }: { title: string; value?: number | string; icon: ComponentType<{ className?: string }>; loading: boolean; unit?: string }) {
  return <Card className="min-w-0 p-4 sm:p-5">
    <div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{title}</p><Icon className="size-4 shrink-0 text-primary/70" /></div>
    {loading ? <div aria-label="加载中" className="mt-3 h-8 w-20 animate-pulse rounded bg-muted" /> : <p className="mt-3 break-all text-2xl font-semibold tracking-tight tabular-nums">{value ?? '—'}{unit && value != null && <span className="ml-1.5 text-xs font-normal text-muted-foreground">{unit}</span>}</p>}
  </Card>;
}

function PeriodStat({ title, value, icon: Icon, loading, unit }: { title: string; value?: number | string; icon: ComponentType<{ className?: string }>; loading: boolean; unit?: string }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 py-3">
    <dt className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="size-4" />{title}</dt>
    <dd className="ml-auto max-w-full break-all text-right text-lg font-semibold tabular-nums">{loading ? <span aria-label="加载中" className="block h-6 w-16 animate-pulse rounded bg-muted" /> : <>{value ?? '—'}{unit && value != null && <span className="ml-1.5 text-xs font-normal text-muted-foreground">{unit}</span>}</>}</dd>
  </div>;
}

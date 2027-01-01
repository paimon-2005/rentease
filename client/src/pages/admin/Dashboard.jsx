import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BarChart3,
  CalendarClock,
  ClipboardList,
  Clock,
  IndianRupee,
  MessagesSquare,
  PackageCheck,
  RefreshCw,
  ShieldAlert,
  Undo2,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  formatDate,
  formatINR,
  hoursLabel,
  initials,
  labelize,
} from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import OrderModal from '../../components/admin/OrderModal.jsx';
import { ErrorState, PageLoader } from '../../components/StateBlocks.jsx';

const STATUS_COLORS = {
  pending: 'bg-amber-400',
  confirmed: 'bg-sky-400',
  active: 'bg-emerald-500',
  return_requested: 'bg-orange-400',
  returned: 'bg-stone-400',
  cancelled: 'bg-red-300',
};

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function MetricCard({ icon: Icon, label, value, hint, tone = 'coral' }) {
  const tones = {
    coral: 'bg-[#FFF0E7] text-coral',
    green: 'bg-emerald-50 text-emerald-700',
    violet: 'bg-violet-50 text-violet-700',
    amber: 'bg-amber-50 text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
    rose: 'bg-rose-50 text-rose-700',
  };
  return (
    <div className="card p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">{label}</p>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${tones[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 font-display text-4xl font-semibold leading-none text-ink">{value}</p>
      <p className="mt-2.5 text-xs leading-relaxed text-ink-soft">{hint}</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="card space-y-4 p-5">
            <div className="flex justify-between"><div className="skeleton h-3 w-28" /><div className="skeleton h-10 w-10" /></div>
            <div className="skeleton h-10 w-32" />
            <div className="skeleton h-3 w-4/5" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="card space-y-4 p-6"><div className="skeleton h-6 w-48" /><div className="skeleton h-60 w-full" /></div>
        <div className="card space-y-4 p-6"><div className="skeleton h-6 w-40" /><div className="skeleton h-60 w-full" /></div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const { data: report } = await api.get('/admin/reports/overview');
      setData(report);
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load the dashboard report.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const chart = useMemo(() => {
    const rows = data?.monthlyRevenue || [];
    const max = Math.max(...rows.map((row) => row.amount), 1);
    return { rows, max };
  }, [data]);

  const statusTotal = useMemo(
    () => (data?.statusBreakdown || []).reduce((sum, row) => sum + row.count, 0),
    [data]
  );

  if (loading) return <DashboardSkeleton />;
  if (error || !data) return <ErrorState message={error || 'Report unavailable.'} onRetry={() => load()} />;

  const { kpis, revenue, statusBreakdown, topProducts, categoryMrr, recentOrders } = data;
  const netCollected = revenue.rentCollected + revenue.depositsHeld - revenue.refundsPaid;
  const totalMrr = categoryMrr.reduce((sum, row) => sum + row.amount, 0);

  const queue = [
    { label: 'Orders to confirm', count: kpis.pendingConfirmations, to: '/admin/orders?status=pending', icon: ClipboardList, tone: 'text-amber-700 bg-amber-50' },
    { label: 'Pickups to complete', count: kpis.returnRequests, to: '/admin/returns', icon: Undo2, tone: 'text-orange-700 bg-orange-50' },
    { label: 'Pending payments', count: revenue.pendingPaymentsCount, to: '/admin/payments?status=pending', icon: Wallet, tone: 'text-coral bg-[#FFF0E7]', hint: formatINR(revenue.pendingDues) },
    { label: 'Open maintenance', count: kpis.openMaintenance, to: '/admin/maintenance', icon: Wrench, tone: 'text-sky-700 bg-sky-50' },
    { label: 'Open disputes', count: kpis.openDisputes, to: '/admin/disputes', icon: MessagesSquare, tone: 'text-violet-700 bg-violet-50' },
    { label: 'Claims to review', count: kpis.pendingClaims, to: '/admin/claims', icon: ShieldAlert, tone: 'text-rose-700 bg-rose-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-coral">{formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
            {greeting()}, {user?.name?.split(' ')[0] || 'there'}.
          </h2>
          <p className="mt-1.5 text-sm text-ink-soft">Here is how rentals, revenue and service are doing today.</p>
        </div>
        <button type="button" onClick={() => load(true)} disabled={refreshing} className="btn-secondary btn-sm w-fit">
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          {refreshing ? 'Refreshing...' : 'Refresh report'}
        </button>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          icon={PackageCheck}
          label="Active rentals"
          value={kpis.activeRentals}
          hint={`${kpis.activeUnits} units on rent, including return requests awaiting pickup.`}
        />
        <MetricCard
          icon={IndianRupee}
          label="Monthly recurring revenue"
          value={formatINR(kpis.mrr)}
          hint="Contracted monthly rent from active and return-requested plans."
          tone="green"
        />
        <MetricCard
          icon={BarChart3}
          label="Stock utilization"
          value={`${kpis.utilization}%`}
          hint={`${kpis.rentedUnits} of ${kpis.totalStock} units are out on rent across ${kpis.productCount} products.`}
          tone="sky"
        />
        <MetricCard
          icon={Users}
          label="Customer retention"
          value={`${kpis.retentionRate}%`}
          hint={`${kpis.repeatCustomers} of ${kpis.customersWithOrders} customers have rented more than once.`}
          tone="violet"
        />
        <MetricCard
          icon={Clock}
          label="Avg maintenance resolution"
          value={hoursLabel(kpis.avgResolutionHours)}
          hint={`${kpis.resolvedMaintenance} resolved requests. Avg dispute resolution: ${hoursLabel(kpis.avgDisputeResolutionHours)}.`}
          tone="amber"
        />
        <MetricCard
          icon={Wallet}
          label="Net cash collected"
          value={formatINR(netCollected)}
          hint={`Rent ${formatINR(revenue.rentCollected)} + deposits ${formatINR(revenue.depositsHeld)} − refunds ${formatINR(revenue.refundsPaid)}.`}
          tone="rose"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        <div className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="font-display text-2xl font-semibold text-ink">Rent collected</h3>
              <p className="mt-1 text-xs text-ink-soft">Paid rent payments over the last six months.</p>
            </div>
            <span className="rounded-full bg-[#FFF0E7] px-3 py-1.5 text-xs font-semibold text-coral">
              6-month total {formatINR(chart.rows.reduce((sum, row) => sum + row.amount, 0))}
            </span>
          </div>

          <div className="mt-7 flex h-64 items-end gap-2 border-b border-[#F3E3D9] pb-0 sm:gap-4">
            {chart.rows.map((row) => {
              const percent = Math.max(3, Math.round((row.amount / chart.max) * 100));
              return (
                <div key={row.key} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-semibold text-ink-soft opacity-80 transition-opacity group-hover:opacity-100 sm:text-[11px]">
                    {row.amount > 0 ? formatINR(row.amount) : '—'}
                  </span>
                  <div className="flex w-full max-w-[54px] flex-1 items-end">
                    <div
                      className={`w-full rounded-t-2xl transition-all duration-500 ${
                        row.amount > 0 ? 'bg-gradient-to-t from-coral to-[#E39B90] group-hover:from-coral-dark' : 'bg-sand'
                      }`}
                      style={{ height: `${percent}%` }}
                      title={`${row.label}: ${formatINR(row.amount)}`}
                    />
                  </div>
                  <span className="pb-2 text-[10px] font-medium text-ink-soft sm:text-xs">{row.label}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#FFF7F2] p-3.5">
              <p className="text-[11px] text-ink-soft">Rent collected (all time)</p>
              <p className="mt-1 font-semibold text-ink">{formatINR(revenue.rentCollected)}</p>
            </div>
            <div className="rounded-2xl bg-[#FFF7F2] p-3.5">
              <p className="text-[11px] text-ink-soft">Deposits currently held</p>
              <p className="mt-1 font-semibold text-ink">{formatINR(revenue.depositsHeld)}</p>
            </div>
            <div className="rounded-2xl bg-[#FFF7F2] p-3.5">
              <p className="text-[11px] text-ink-soft">Deposits refunded</p>
              <p className="mt-1 font-semibold text-ink">{formatINR(revenue.refundsPaid)}</p>
            </div>
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <h3 className="font-display text-2xl font-semibold text-ink">Order pipeline</h3>
          <p className="mt-1 text-xs text-ink-soft">{statusTotal} orders all time, by current stage.</p>
          <div className="mt-5 space-y-4">
            {statusBreakdown.map((row) => {
              const width = statusTotal ? Math.round((row.count / statusTotal) * 100) : 0;
              return (
                <div key={row.status}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-ink">{labelize(row.status)}</span>
                    <span className="text-ink-soft">{row.count} · {width}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#F7E9E0]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${STATUS_COLORS[row.status] || 'bg-coral'}`}
                      style={{ width: `${row.count ? Math.max(3, width) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 border-t border-dashed border-[#EBDAD0] pt-5">
            <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">MRR by category</h4>
            {categoryMrr.length === 0 ? (
              <p className="mt-2 text-xs text-ink-soft">No active rentals yet.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {categoryMrr.map((row) => (
                  <div key={row.category}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium capitalize text-ink">{row.category}</span>
                      <span className="text-ink-soft">{formatINR(row.amount)} · {totalMrr ? Math.round((row.amount / totalMrr) * 100) : 0}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#F7E9E0]">
                      <div className="h-full rounded-full bg-coral/80" style={{ width: `${totalMrr ? Math.max(3, Math.round((row.amount / totalMrr) * 100)) : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Queue + top products */}
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <div className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-semibold text-ink">Today’s work queue</h3>
              <p className="mt-1 text-xs text-ink-soft">Jump straight to the items that need a decision.</p>
            </div>
            <CalendarClock className="h-5 w-5 text-coral" aria-hidden="true" />
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {queue.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="group flex items-center gap-3 rounded-2xl border border-[#F3E3D9] bg-[#FFFDFB] p-4 transition-all hover:-translate-y-0.5 hover:border-peach hover:shadow-card"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${item.tone}`}>
                  <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-ink-soft">{item.label}</p>
                  <p className="font-display text-2xl font-semibold leading-tight text-ink">{item.count}</p>
                  {item.hint && <p className="text-[11px] text-ink-light">{item.hint} pending</p>}
                </div>
                <ArrowUpRight className="h-4 w-4 text-ink-light transition-colors group-hover:text-coral" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <h3 className="font-display text-2xl font-semibold text-ink">Top products by MRR</h3>
          <p className="mt-1 text-xs text-ink-soft">Where your recurring rent comes from right now.</p>
          {topProducts.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-[#FFF7F2] p-5 text-sm text-ink-soft">No active rentals yet. Top products will appear once orders are delivered.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {topProducts.map((product, index) => (
                <li key={product.productId} className="flex items-center gap-3 rounded-2xl border border-[#F6E9E1] p-3">
                  <span className="w-4 shrink-0 text-center font-display text-lg font-semibold text-coral/50">{index + 1}</span>
                  <img
                    src={product.image || '/images/placeholder.svg'}
                    alt=""
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = '/images/placeholder.svg';
                    }}
                    className="h-12 w-14 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{product.name}</p>
                    <p className="text-[11px] text-ink-soft">{product.units} {product.units === 1 ? 'unit' : 'units'} on rent</p>
                  </div>
                  <span className="shrink-0 font-display text-lg font-semibold text-ink">{formatINR(product.monthlyRevenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent orders */}
      <div className="table-wrap">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5">
          <div>
            <h3 className="font-display text-2xl font-semibold text-ink">Recent orders</h3>
            <p className="mt-1 text-xs text-ink-soft">The latest rental requests across all customers.</p>
          </div>
          <Link to="/admin/orders" className="btn-secondary btn-sm">
            All orders <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="border-t border-[#F6E9E1] px-5 py-8 text-sm text-ink-soft">No orders yet.</p>
        ) : (
          <table className="table-base">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Status</th>
                <th>Monthly rent</th>
                <th>Delivery</th>
                <th>Placed</th>
                <th aria-label="Open" />
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order) => (
                <tr key={order._id}>
                  <td>
                    <button type="button" onClick={() => setSelectedOrder(order._id)} className="font-mono text-xs font-semibold text-coral hover:underline">
                      {order.orderNumber}
                    </button>
                  </td>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-peach/60 text-[10px] font-bold text-ink">
                        {initials(order.user?.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{order.user?.name || 'Unknown'}</p>
                        <p className="truncate text-[11px] text-ink-soft">{order.user?.email}</p>
                      </div>
                    </div>
                  </td>
                  <td><StatusBadge status={order.status} type="order" /></td>
                  <td className="font-semibold text-ink">{formatINR(order.monthlyTotal)}</td>
                  <td className="text-ink-soft">{formatDate(order.deliveryDate)}</td>
                  <td className="text-ink-soft">{formatDate(order.createdAt)}</td>
                  <td>
                    <button type="button" onClick={() => setSelectedOrder(order._id)} className="btn-ghost btn-sm whitespace-nowrap">
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <OrderModal
        orderId={selectedOrder}
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        onChanged={() => load(true)}
      />
    </div>
  );
}

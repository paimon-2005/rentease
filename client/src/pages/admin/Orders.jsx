import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardList, Eye, Search } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { ORDER_STATUS_LABELS, SLOT_SHORT, formatDate, formatINR, initials, labelize } from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Pagination from '../../components/Pagination.jsx';
import OrderModal from '../../components/admin/OrderModal.jsx';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/StateBlocks.jsx';

const STATUS_OPTIONS = ['pending', 'confirmed', 'active', 'return_requested', 'returned', 'cancelled'];

export default function AdminOrders() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/orders', {
        params: { status: status || undefined, q: q || undefined, page, limit: 15 },
      });
      setItems(data.items || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load orders.'));
    } finally {
      setLoading(false);
    }
  }, [status, q, page]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = (value) => {
    setPage(1);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set('status', value);
        else next.delete('status');
        return next;
      },
      { replace: true }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-ink">Orders</h2>
        <p className="mt-1.5 max-w-2xl text-sm text-ink-soft">
          Confirm new requests, mark deliveries as active, manage pickups and open any order to see its full payment ledger.
        </p>
      </div>

      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
          <label htmlFor="admin-order-search" className="sr-only">Search orders</label>
          <input
            id="admin-order-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search order no., customer, phone or city..."
            className="input py-2.5 pl-10"
          />
        </div>
        <select
          aria-label="Filter orders by status"
          value={status}
          onChange={(event) => changeStatus(event.target.value)}
          className="input py-2.5 sm:w-56"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((value) => (
            <option key={value} value={value}>{ORDER_STATUS_LABELS[value]}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders match these filters"
          description="Try clearing the search or selecting a different status."
          action={
            (status || search) ? (
              <button type="button" onClick={() => { setSearch(''); changeStatus(''); }} className="btn-secondary">Clear filters</button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table-base min-w-[920px]">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Delivery</th>
                  <th>Rent / month</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((order) => {
                  const units = order.items.reduce((sum, item) => sum + item.qty, 0);
                  return (
                    <tr key={order._id}>
                      <td>
                        <p className="font-mono text-xs font-semibold text-coral">{order.orderNumber}</p>
                        <p className="mt-1 text-[11px] text-ink-light">{formatDate(order.createdAt)}</p>
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-peach/60 text-[10px] font-bold text-ink">
                            {initials(order.user?.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="max-w-[135px] truncate text-sm font-medium text-ink">{order.user?.name || 'Unknown'}</p>
                            <p className="max-w-[135px] truncate text-[11px] text-ink-soft">{order.user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <p className="max-w-[160px] truncate text-sm text-ink">{order.items.map((item) => item.name).join(', ')}</p>
                        <p className="text-[11px] text-ink-soft">{units} {units === 1 ? 'unit' : 'units'} · {order.tenureMonths}-month plan</p>
                      </td>
                      <td>
                        <p className="text-sm text-ink">{formatDate(order.deliveryDate)}</p>
                        <p className="text-[11px] text-ink-soft">{order.deliveryAddress.city} · {SLOT_SHORT[order.deliverySlot] || order.deliverySlot}</p>
                      </td>
                      <td className="font-semibold text-ink">{formatINR(order.monthlyTotal)}</td>
                      <td><StatusBadge status={order.status} type="order" /></td>
                      <td className="text-right">
                        <button type="button" onClick={() => setSelectedOrder(order._id)} className="btn-secondary btn-sm">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-ink-soft">Showing {items.length} of {pagination.total} orders{status ? ` · ${labelize(status)}` : ''}.</p>
          <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
        </>
      )}

      <OrderModal
        orderId={selectedOrder}
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        onChanged={load}
      />
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Search, UserCheck, UserX, Users as UsersIcon } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ROLE_LABELS, formatDate, formatINR, initials } from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Pagination from '../../components/Pagination.jsx';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/StateBlocks.jsx';

const ROLES = ['user', 'admin', 'vendor'];

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);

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
      const { data } = await api.get('/admin/users', {
        params: {
          q: q || undefined,
          role: roleFilter || undefined,
          status: statusFilter || undefined,
          page,
          limit: 15,
        },
      });
      setItems(data.items || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load users.'));
    } finally {
      setLoading(false);
    }
  }, [q, roleFilter, statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const updateUser = async (target, payload, successMessage) => {
    setBusyId(target._id);
    try {
      const { data } = await api.patch(`/admin/users/${target._id}`, payload);
      setItems((prev) =>
        prev.map((item) =>
          item._id === target._id ? { ...item, ...data.user, stats: item.stats } : item
        )
      );
      toast(successMessage, 'success');
    } catch (err) {
      toast(getErrorMessage(err, 'Could not update this user.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setRoleFilter('');
    setStatusFilter('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-ink">Users & team access</h2>
        <p className="mt-1.5 max-w-3xl text-sm text-ink-soft">
          View customers and their rental activity. You can promote a teammate to vendor or admin, or deactivate an account without deleting its history. You cannot change your own access.
        </p>
      </div>

      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
          <label htmlFor="admin-user-search" className="sr-only">Search users</label>
          <input
            id="admin-user-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email or phone..."
            className="input py-2.5 pl-10"
          />
        </div>
        <select aria-label="Filter by role" value={roleFilter} onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }} className="input py-2.5 lg:w-44">
          <option value="">All roles</option>
          {ROLES.map((value) => <option key={value} value={value}>{ROLE_LABELS[value]}</option>)}
        </select>
        <select aria-label="Filter by account status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="input py-2.5 lg:w-44">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title="No users found"
          description="Try a different search, role or status filter."
          action={(search || roleFilter || statusFilter) ? <button type="button" onClick={clearFilters} className="btn-secondary">Clear filters</button> : null}
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table-base min-w-[1040px]">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Rentals</th>
                  <th>Contract value</th>
                  <th>Joined</th>
                  <th className="text-right">Access</th>
                </tr>
              </thead>
              <tbody>
                {items.map((user) => {
                  const isSelf = String(user._id) === String(currentUser?._id);
                  const busy = busyId === user._id;
                  return (
                    <tr key={user._id} className={!user.isActive ? 'opacity-70' : ''}>
                      <td>
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-peach/60 text-xs font-bold text-ink">
                            {initials(user.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 font-semibold text-ink">
                              <span className="max-w-[190px] truncate">{user.name}</span>
                              {isSelf && <span className="rounded-full bg-[#FFF0E7] px-2 py-0.5 text-[10px] font-semibold text-coral">You</span>}
                            </p>
                            <p className="max-w-[220px] truncate text-[11px] text-ink-soft">{user.email}</p>
                            {user.phone && <p className="text-[11px] text-ink-light">{user.phone}</p>}
                          </div>
                        </div>
                      </td>
                      <td>
                        <label className="sr-only" htmlFor={`role-${user._id}`}>Role for {user.name}</label>
                        <select
                          id={`role-${user._id}`}
                          value={user.role}
                          disabled={isSelf || busy}
                          onChange={(event) => {
                            const nextRole = event.target.value;
                            updateUser(user, { role: nextRole }, `${user.name} is now ${ROLE_LABELS[nextRole]}.`);
                          }}
                          className="input min-w-[120px] py-2 text-xs disabled:bg-sand/50"
                        >
                          {ROLES.map((value) => <option key={value} value={value}>{ROLE_LABELS[value]}</option>)}
                        </select>
                      </td>
                      <td>
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${user.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <p className="text-sm font-medium text-ink">{user.stats?.orders || 0} total</p>
                        <p className="text-[11px] text-ink-soft">{user.stats?.activeRentals || 0} active now</p>
                      </td>
                      <td className="whitespace-nowrap font-semibold text-ink">{formatINR(user.stats?.contractValue || 0)}</td>
                      <td className="whitespace-nowrap text-ink-soft">{formatDate(user.createdAt)}</td>
                      <td>
                        <div className="flex items-center justify-end">
                          {isSelf ? (
                            <span className="text-[11px] text-ink-light">Managed by you</span>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                updateUser(
                                  user,
                                  { isActive: !user.isActive },
                                  `${user.name} is now ${!user.isActive ? 'active' : 'inactive'}.`
                                )
                              }
                              className={user.isActive ? 'btn-danger btn-sm' : 'btn-secondary btn-sm'}
                            >
                              {user.isActive ? <UserX className="h-3.5 w-3.5" aria-hidden="true" /> : <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                              {busy ? 'Saving...' : user.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-ink-soft">Showing {items.length} of {pagination.total} users. Role badges: customers, vendors and admins.</p>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status="user" type="role" label="Customer" />
            <StatusBadge status="vendor" type="role" label="Vendor" />
            <StatusBadge status="admin" type="role" label="Admin" />
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
        </>
      )}
    </div>
  );
}

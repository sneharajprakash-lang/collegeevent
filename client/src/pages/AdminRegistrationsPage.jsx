import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import api from '../api/client';
import { DEPARTMENTS, YEARS } from '../constants/options';
import { formatISTDateTime } from '../utils/date';

export default function AdminRegistrationsPage() {
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    event: '',
    department: '',
    year: '',
    page: 1,
  });

  useEffect(() => {
    api
      .get('/events', { params: { includeArchived: 'true' } })
      .then((res) => setEvents(res.data?.data?.events || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      setError('');
      const params = { page: filters.page, limit: 15 };
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.event) params.event = filters.event;
      if (filters.department) params.department = filters.department;
      if (filters.year) params.year = filters.year;

      api
        .get('/admin/registrations', { params })
        .then((res) => {
          setRegistrations(res.data?.data?.registrations || []);
          setPagination(res.data?.data?.pagination || { page: 1, totalPages: 1, total: 0 });
        })
        .catch((err) => setError(err.response?.data?.message || 'Failed to load registrations'))
        .finally(() => setLoading(false));
    }, 200);

    return () => clearTimeout(timer);
  }, [filters]);

  const exportUrl = () => {
    const params = new URLSearchParams();
    if (filters.search.trim()) params.set('search', filters.search.trim());
    if (filters.event) params.set('event', filters.event);
    if (filters.department) params.set('department', filters.department);
    if (filters.year) params.set('year', filters.year);
    const base = import.meta.env.VITE_API_URL || '/api';
    return `${base}/admin/registrations/export?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            All Registrations ({pagination.total})
          </h2>
          <p className="text-xs text-slate-500">
            Search, filter by event/department/year, and export sanitized CSV reports.
          </p>
        </div>

        <a
          href={exportUrl()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </a>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
            placeholder="Name, Reg No, ID, Email..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <select
          value={filters.event}
          onChange={(e) => setFilters({ ...filters, event: e.target.value, page: 1 })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Events</option>
          {events.map((evt) => (
            <option key={evt._id} value={evt._id}>
              {evt.name}
            </option>
          ))}
        </select>

        <select
          value={filters.department}
          onChange={(e) => setFilters({ ...filters, department: e.target.value, page: 1 })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={filters.year}
          onChange={(e) => setFilters({ ...filters, year: e.target.value, page: 1 })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Years</option>
          {YEARS.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-2xl bg-slate-200/70 animate-pulse" />
      ) : registrations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-600">
          No registrations match your current filters.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Reg ID</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Dept / Year</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Registered (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.map((reg) => (
                  <tr key={reg._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-800">
                      {reg.registrationId}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{reg.studentName}</p>
                      <p className="text-xs text-slate-500">
                        {reg.registerNumber} · {reg.email}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {reg.department} · {reg.year}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-900">
                      {reg.event?.name || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          reg.status === 'Confirmed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {reg.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatISTDateTime(reg.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

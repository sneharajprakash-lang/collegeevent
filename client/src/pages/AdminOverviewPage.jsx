import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Calendar, CheckCircle2, Users } from 'lucide-react';
import api from '../api/client';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/stats')
      .then((res) => setStats(res.data?.data?.stats || null))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
        {error}
      </div>
    );
  }

  const cards = [
    {
      label: 'Active Events',
      value: stats?.activeEvents ?? 0,
      sub: `${stats?.archivedEvents ?? 0} archived`,
      icon: Calendar,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Confirmed Registrations',
      value: stats?.confirmedRegistrations ?? 0,
      sub: `${stats?.cancelledRegistrations ?? 0} cancelled`,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Seat Utilization',
      value: `${stats?.totalSeatsTaken ?? 0} / ${stats?.totalCapacity ?? 0}`,
      sub: 'Across active events',
      icon: Users,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Registered Students',
      value: stats?.totalStudents ?? 0,
      sub: 'Student accounts',
      icon: Archive,
      color: 'bg-slate-100 text-slate-700',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {c.label}
                </span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${c.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{c.value}</p>
              <p className="text-xs text-slate-500 mt-1">{c.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Quick Actions</h2>
          <p className="text-sm text-slate-600">
            Create new events, adjust seat capacity, or export registration records to CSV.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/events"
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
          >
            Manage Events
          </Link>
          <Link
            to="/admin/registrations"
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
          >
            View &amp; Export Registrations
          </Link>
        </div>
      </div>
    </div>
  );
}

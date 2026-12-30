import { NavLink, Outlet } from 'react-router-dom';
import { CalendarCog, ClipboardList, LayoutDashboard } from 'lucide-react';

export default function AdminLayout() {
  const tabClass = ({ isActive }) =>
    `inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Administrator Portal
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage campus events, capacity, and student registrations.
          </p>
        </div>

        <nav className="flex flex-wrap gap-2">
          <NavLink to="/admin" end className={tabClass}>
            <LayoutDashboard className="w-4 h-4" />
            Overview
          </NavLink>
          <NavLink to="/admin/events" className={tabClass}>
            <CalendarCog className="w-4 h-4" />
            Events
          </NavLink>
          <NavLink to="/admin/registrations" className={tabClass}>
            <ClipboardList className="w-4 h-4" />
            Registrations
          </NavLink>
        </nav>
      </div>

      <Outlet />
    </div>
  );
}

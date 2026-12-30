import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Mailam Engineering College — Campus Event Hub
            </p>
            <p className="text-xs text-slate-500">
              All event timings are displayed in Indian Standard Time (IST).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
          <Link to="/events" className="hover:text-indigo-600">
            Browse Events
          </Link>
          <Link to="/login" className="hover:text-indigo-600">
            Student Login
          </Link>
          <Link to="/admin/login" className="hover:text-indigo-600">
            Admin Portal
          </Link>
        </div>
      </div>
    </footer>
  );
}

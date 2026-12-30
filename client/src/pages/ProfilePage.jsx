import { Link } from 'react-router-dom';
import { GraduationCap, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-xl font-bold">
            {user?.name?.charAt(0)?.toUpperCase() || 'S'}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{user?.name}</h1>
            <p className="text-sm text-slate-500">Student Profile · Mailam Engineering College</p>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              <User className="w-3.5 h-3.5" /> Full Name
            </dt>
            <dd className="font-semibold text-slate-900">{user?.name}</dd>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              <Mail className="w-3.5 h-3.5" /> Email
            </dt>
            <dd className="font-semibold text-slate-900">{user?.email}</dd>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              <GraduationCap className="w-3.5 h-3.5" /> Department
            </dt>
            <dd className="font-semibold text-slate-900">{user?.department}</dd>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              <GraduationCap className="w-3.5 h-3.5" /> Year of Study
            </dt>
            <dd className="font-semibold text-slate-900">{user?.year}</dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/dashboard"
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
          >
            View My Registrations
          </Link>
          <Link
            to="/events"
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
          >
            Browse Events
          </Link>
        </div>
      </div>
    </div>
  );
}

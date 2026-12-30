import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Download } from 'lucide-react';
import api from '../api/client';
import { formatISTDateTime } from '../utils/date';

export default function ConfirmationPage() {
  const { id } = useParams();
  const location = useLocation();
  const [registration, setRegistration] = useState(location.state?.registration || null);
  const [loading, setLoading] = useState(!location.state?.registration);
  const [error, setError] = useState('');

  useEffect(() => {
    if (registration) return;
    api
      .get(`/registrations/${id}`)
      .then((res) => setRegistration(res.data?.data?.registration || null))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load confirmation'))
      .finally(() => setLoading(false));
  }, [id, registration]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="h-72 rounded-2xl bg-slate-200/70 animate-pulse" />
      </div>
    );
  }

  if (error || !registration) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <p className="text-rose-600 font-semibold mb-3">{error || 'Confirmation not found'}</p>
        <Link to="/dashboard" className="text-sm font-semibold text-indigo-600 hover:underline">
          Go to Dashboard
        </Link>
      </div>
    );
  }

  const pdfUrl = `${import.meta.env.VITE_API_URL || '/api'}/registrations/${registration._id}/pdf`;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Registration Confirmed!</h1>
          <p className="text-sm text-slate-600 mt-1">
            Your seat has been reserved. Keep your Registration ID handy for check-in.
          </p>
          <div className="mt-4 px-5 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200">
            <span className="text-xs uppercase tracking-wider text-indigo-600 font-semibold block">
              Registration ID
            </span>
            <span className="text-lg font-extrabold text-indigo-900 tracking-wide">
              {registration.registrationId}
            </span>
          </div>
        </div>

        <div className="space-y-4 text-sm border-t border-b border-slate-200 py-5 mb-6">
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Event</span>
            <span className="font-semibold text-slate-900 text-right">
              {registration.event?.name}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Date &amp; Time (IST)</span>
            <span className="font-medium text-slate-900 text-right">
              {formatISTDateTime(registration.event?.startAt)}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Venue</span>
            <span className="font-medium text-slate-900 text-right">
              {registration.event?.venue}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Participant</span>
            <span className="font-medium text-slate-900 text-right">
              {registration.studentName} ({registration.registerNumber})
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Department &amp; Year</span>
            <span className="font-medium text-slate-900 text-right">
              {registration.department} · {registration.year}
            </span>
          </div>
          {registration.event?.isTeamEvent && (
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Team</span>
              <span className="font-medium text-slate-900 text-right">
                {registration.teamName || '—'} ({registration.teamSize} members)
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <a
            href={pdfUrl}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm"
          >
            <Download className="w-4 h-4" />
            Download PDF Confirmation
          </a>
          <Link
            to="/dashboard"
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
          >
            Go to My Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

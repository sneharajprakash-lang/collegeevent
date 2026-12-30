import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Download, MapPin, XCircle } from 'lucide-react';
import api from '../api/client';
import { formatISTDateTime } from '../utils/date';

export default function StudentDashboardPage() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [cancellingId, setCancellingId] = useState('');

  const loadRegistrations = () => {
    setLoading(true);
    api
      .get('/registrations/my')
      .then((res) => setRegistrations(res.data?.data?.registrations || []))
      .catch((err) =>
        setMessage({
          type: 'error',
          text: err.response?.data?.message || 'Failed to load your registrations',
        })
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRegistrations();
  }, []);

  const handleCancel = async (regId) => {
    setMessage({ type: '', text: '' });
    setCancellingId(regId);
    try {
      const res = await api.patch(`/registrations/${regId}/cancel`);
      const updated = res.data?.data?.registration;
      setRegistrations((prev) => prev.map((r) => (r._id === regId ? updated : r)));
      setMessage({ type: 'success', text: 'Registration cancelled and seat released.' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Unable to cancel registration',
      });
    } finally {
      setCancellingId('');
    }
  };

  const apiBase = import.meta.env.VITE_API_URL || '/api';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">My Registrations</h1>
          <p className="text-sm text-slate-600 mt-1">
            View your registered events, download PDF passes, or cancel if permitted.
          </p>
        </div>
        <Link
          to="/events"
          className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
        >
          Browse More Events
        </Link>
      </div>

      {message.text && (
        <div
          className={`mb-6 p-4 rounded-xl border text-sm ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : registrations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-slate-800 font-semibold mb-1">No registrations yet</p>
          <p className="text-sm text-slate-500 mb-5">
            Explore upcoming campus events and reserve your seat.
          </p>
          <Link
            to="/events"
            className="inline-block px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {registrations.map((reg) => {
            const canCancel =
              reg.status === 'Confirmed' && reg.event?.allowCancellation !== false;

            return (
              <div
                key={reg._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800">
                      {reg.registrationId}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        reg.status === 'Confirmed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {reg.status}
                    </span>
                    <span className="text-xs font-medium text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
                      {reg.event?.category}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">
                    <Link to={`/events/${reg.event?._id}`} className="hover:text-indigo-600">
                      {reg.event?.name || 'Event'}
                    </Link>
                  </h2>

                  <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-indigo-600" />
                      {formatISTDateTime(reg.event?.startAt)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-indigo-600" />
                      {reg.event?.venue}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <a
                    href={`${apiBase}/registrations/${reg._id}/pdf`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
                  >
                    <Download className="w-4 h-4" />
                    PDF Pass
                  </a>

                  {reg.status === 'Confirmed' && (
                    <button
                      type="button"
                      disabled={!canCancel || cancellingId === reg._id}
                      onClick={() => handleCancel(reg._id)}
                      title={
                        canCancel
                          ? 'Cancel registration and release seat'
                          : 'Cancellation is not allowed for this event'
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        canCancel
                          ? 'text-rose-700 bg-rose-50 hover:bg-rose-100 cursor-pointer'
                          : 'text-slate-400 bg-slate-100 cursor-not-allowed'
                      }`}
                    >
                      <XCircle className="w-4 h-4" />
                      {cancellingId === reg._id
                        ? 'Cancelling...'
                        : canCancel
                        ? 'Cancel'
                        : 'Non-Cancellable'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

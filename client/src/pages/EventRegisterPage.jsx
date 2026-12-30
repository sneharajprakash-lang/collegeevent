import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { DEPARTMENTS, YEARS } from '../constants/options';
import { formatISTDateTime } from '../utils/date';

const MOBILE_REGEX = /^[6-9]\d{9}$/;

export default function EventRegisterPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    studentName: user?.name || '',
    registerNumber: '',
    email: user?.email || '',
    mobile: '',
    college: 'Mailam Engineering College',
    department: user?.department || 'CSE',
    year: user?.year || '1st Year',
    teamName: '',
    teamSize: 1,
  });

  useEffect(() => {
    api
      .get(`/events/${id}`)
      .then((res) => setEvent(res.data?.data?.event || null))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load event'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.registerNumber.trim().length < 4) {
      return setError('Please enter a valid register number');
    }
    if (!MOBILE_REGEX.test(form.mobile.trim())) {
      return setError('Please enter a valid 10-digit Indian mobile number');
    }
    if (event?.isTeamEvent && (form.teamSize < 1 || form.teamSize > event.maxTeamSize)) {
      return setError(`Team size must be between 1 and ${event.maxTeamSize}`);
    }

    setSubmitting(true);
    try {
      const res = await api.post('/registrations', {
        eventId: id,
        registerNumber: form.registerNumber.trim().toUpperCase(),
        studentName: form.studentName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        college: form.college.trim(),
        department: form.department,
        year: form.year,
        teamName: event?.isTeamEvent ? form.teamName.trim() : '',
        teamSize: event?.isTeamEvent ? Number(form.teamSize) : 1,
      });

      const registration = res.data?.data?.registration;
      navigate(`/registrations/${registration._id}/confirmation`, {
        state: { registration },
        replace: true,
      });
    } catch (err) {
      setError(
        err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.message ||
          'Registration failed'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="h-96 rounded-2xl bg-slate-200/70 animate-pulse" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <p className="text-rose-600 font-semibold mb-3">{error || 'Event not found'}</p>
        <Link to="/events" className="text-sm font-semibold text-indigo-600 hover:underline">
          ← Back to Events
        </Link>
      </div>
    );
  }

  const isFull = event.seatsTaken >= event.capacity;
  const isDeadlinePassed = new Date() > new Date(event.registrationDeadline);
  const canRegister = !isFull && !isDeadlinePassed && !event.isArchived;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <Link
        to={`/events/${id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Event Details
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-indigo-900 text-white p-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
            {event.category}
          </span>
          <h1 className="text-2xl font-bold mt-1">{event.name}</h1>
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-indigo-100">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4" /> {formatISTDateTime(event.startAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4" /> {event.venue}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {!canRegister ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              {isFull
                ? 'This event is currently full.'
                : 'Registration deadline has passed for this event.'}
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Student Name
                    </label>
                    <input
                      type="text"
                      required
                      value={form.studentName}
                      onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Register Number
                    </label>
                    <input
                      type="text"
                      required
                      value={form.registerNumber}
                      onChange={(e) => setForm({ ...form, registerNumber: e.target.value })}
                      placeholder="e.g. MEC23CS015"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.mobile}
                      onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                      placeholder="10-digit mobile (e.g. 9876543210)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    College Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.college}
                    onChange={(e) => setForm({ ...form, college: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Department
                    </label>
                    <select
                      value={form.department}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Year of Study
                    </label>
                    <select
                      value={form.year}
                      onChange={(e) => setForm({ ...form, year: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {event.isTeamEvent && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Team Name (Optional)
                      </label>
                      <input
                        type="text"
                        value={form.teamName}
                        onChange={(e) => setForm({ ...form, teamName: e.target.value })}
                        placeholder="e.g. ByteBuilders"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Team Size (Max {event.maxTeamSize})
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={event.maxTeamSize}
                        required
                        value={form.teamSize}
                        onChange={(e) => setForm({ ...form, teamSize: Number(e.target.value) })}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Confirming Registration...' : 'Confirm Registration'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

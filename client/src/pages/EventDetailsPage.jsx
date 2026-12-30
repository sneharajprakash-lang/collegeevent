import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
} from 'lucide-react';
import api from '../api/client';
import { formatISTDateTime } from '../utils/date';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80';

export default function EventDetailsPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/events/${id}`)
      .then((res) => setEvent(res.data?.data?.event || null))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load event details'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="h-96 rounded-2xl bg-slate-200/70 animate-pulse" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <p className="text-rose-600 font-semibold mb-3">{error || 'Event not found'}</p>
          <Link to="/events" className="text-sm font-semibold text-indigo-600 hover:underline">
            ← Back to Events
          </Link>
        </div>
      </div>
    );
  }

  const availableSeats = Math.max(0, event.capacity - event.seatsTaken);
  const isFull = availableSeats <= 0;
  const isDeadlinePassed = new Date() > new Date(event.registrationDeadline);
  const isOpen = !isFull && !isDeadlinePassed && !event.isArchived;
  const fillPct = Math.min(100, Math.round((event.seatsTaken / event.capacity) * 100));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Events
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="relative h-64 sm:h-80 bg-slate-100">
          <img
            src={event.imageUrl || FALLBACK_IMG}
            alt={event.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-transparent to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 text-white">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-indigo-600 mb-2">
              {event.category}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{event.name}</h1>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Status Alert */}
          {!isOpen && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Registration Closed</p>
                <p>
                  {event.isArchived
                    ? 'This event has been archived by the administrator.'
                    : isFull
                    ? 'All seats for this event have been filled.'
                    : 'The registration deadline for this event has passed.'}
                </p>
              </div>
            </div>
          )}

          {/* Meta Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-2xl p-5 border border-slate-200">
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Date &amp; Time (IST)
                </p>
                <p className="text-sm font-medium text-slate-900">
                  {formatISTDateTime(event.startAt)}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Venue
                </p>
                <p className="text-sm font-medium text-slate-900">{event.venue}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Registration Deadline
                </p>
                <p className="text-sm font-medium text-slate-900">
                  {formatISTDateTime(event.registrationDeadline)}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="w-5 h-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Participation
                </p>
                <p className="text-sm font-medium text-slate-900">
                  {event.isTeamEvent
                    ? `Team Event (up to ${event.maxTeamSize} members)`
                    : 'Individual Event'}
                </p>
              </div>
            </div>
          </div>

          {/* Seat Bar */}
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-semibold text-slate-700">Seat Availability</span>
              <span className="font-bold text-slate-900">
                {availableSeats} available ({event.seatsTaken} / {event.capacity} taken)
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  isFull ? 'bg-amber-500' : 'bg-indigo-600'
                }`}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>

          {/* Description & Requirements */}
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">About This Event</h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          </div>

          {event.requirements && (
            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100">
              <h3 className="text-sm font-bold text-indigo-900 mb-1">
                Registration Requirements
              </h3>
              <p className="text-sm text-indigo-800 whitespace-pre-line">{event.requirements}</p>
            </div>
          )}

          <div className="flex items-center justify-between flex-wrap gap-4 pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {event.allowCancellation
                ? 'Cancellation is permitted before the event.'
                : 'Cancellation is not permitted once confirmed.'}
            </div>

            {isOpen ? (
              <Link
                to={`/events/${event._id}/register`}
                className="px-6 py-3 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors"
              >
                Register Now →
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="px-6 py-3 rounded-xl text-sm font-semibold text-slate-400 bg-slate-100 cursor-not-allowed"
              >
                {isFull ? 'Event Full' : 'Registration Closed'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

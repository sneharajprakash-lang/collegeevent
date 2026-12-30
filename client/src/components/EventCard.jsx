import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { formatISTDateTime } from '../utils/date';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80';

export default function EventCard({ event }) {
  const availableSeats = Math.max(0, event.capacity - event.seatsTaken);
  const isFull = availableSeats <= 0;
  const isDeadlinePassed = new Date() > new Date(event.registrationDeadline);
  const isOpen = !isFull && !isDeadlinePassed && !event.isArchived;

  return (
    <article className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
      <div className="relative h-44 bg-slate-100 overflow-hidden">
        <img
          src={event.imageUrl || FALLBACK_IMG}
          alt={event.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-indigo-700 shadow-sm">
          {event.category}
        </span>
        <span
          className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold shadow-sm ${
            isOpen
              ? 'bg-emerald-500 text-white'
              : isFull
              ? 'bg-amber-500 text-white'
              : 'bg-rose-600 text-white'
          }`}
        >
          {isOpen ? `${availableSeats} seats left` : isFull ? 'Full' : 'Closed'}
        </span>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <h3 className="text-lg font-bold text-slate-900 line-clamp-2 mb-2">{event.name}</h3>
        <p className="text-sm text-slate-600 line-clamp-2 mb-4">{event.description}</p>

        <div className="space-y-2 text-xs text-slate-600 mb-5 mt-auto">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>{formatISTDateTime(event.startAt)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Deadline: {formatISTDateTime(event.registrationDeadline)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>
              {event.seatsTaken} / {event.capacity} registered
              {event.isTeamEvent ? ` · Team (up to ${event.maxTeamSize})` : ' · Individual'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
          <Link
            to={`/events/${event._id}`}
            className="flex-1 text-center px-3 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            Details
          </Link>
          {isOpen ? (
            <Link
              to={`/events/${event._id}/register`}
              className="flex-1 text-center px-3 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
            >
              Register Now
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="flex-1 text-center px-3 py-2 rounded-xl text-sm font-semibold text-slate-400 bg-slate-100 cursor-not-allowed"
            >
              {isFull ? 'Event Full' : 'Deadline Passed'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

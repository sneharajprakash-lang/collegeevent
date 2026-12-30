import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { AppError, sendSuccess } from '../utils/AppError.js';
import { eventBodySchema } from '../utils/validation.js';
import { EVENT_CATEGORIES } from '../config/constants.js';

export async function listEvents(req, res, next) {
  try {
    const { search = '', category = '', date = '', includeArchived = '' } = req.query;
    const filter = {};

    if (includeArchived !== 'true') {
      filter.isArchived = false;
    }

    if (search && typeof search === 'string') {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = { $regex: escaped, $options: 'i' };
    }

    if (category && EVENT_CATEGORIES.includes(category)) {
      filter.category = category;
    }

    if (date && typeof date === 'string') {
      // Filter by IST calendar date (YYYY-MM-DD) -> UTC range
      const dayStartIst = new Date(`${date}T00:00:00+05:30`);
      const dayEndIst = new Date(`${date}T23:59:59.999+05:30`);
      if (!Number.isNaN(dayStartIst.getTime()) && !Number.isNaN(dayEndIst.getTime())) {
        filter.startAt = { $gte: dayStartIst, $lte: dayEndIst };
      }
    }

    const events = await Event.find(filter).sort({ startAt: 1 });
    return sendSuccess(res, {
      message: 'Events fetched successfully',
      data: { events },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getEventById(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return next(new AppError('Event not found', 404));
    }
    return sendSuccess(res, {
      message: 'Event details fetched successfully',
      data: { event },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createEvent(req, res, next) {
  try {
    const parsed = eventBodySchema.parse(req.body);
    const event = await Event.create({
      ...parsed,
      maxTeamSize: parsed.isTeamEvent ? parsed.maxTeamSize : 1,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Event created successfully',
      data: { event },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateEvent(req, res, next) {
  try {
    const parsed = eventBodySchema.parse(req.body);
    const event = await Event.findById(req.params.id);
    if (!event) {
      return next(new AppError('Event not found', 404));
    }

    if (parsed.capacity < event.seatsTaken) {
      return next(
        new AppError(
          `Capacity cannot be reduced below current confirmed seats (${event.seatsTaken})`,
          400
        )
      );
    }

    Object.assign(event, {
      ...parsed,
      maxTeamSize: parsed.isTeamEvent ? parsed.maxTeamSize : 1,
    });
    await event.save();

    return sendSuccess(res, {
      message: 'Event updated successfully',
      data: { event },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return next(new AppError('Event not found', 404));
    }

    const registrationCount = await Registration.countDocuments({ event: event._id });
    if (registrationCount > 0) {
      event.isArchived = true;
      await event.save();
      return sendSuccess(res, {
        message: 'Event has existing registrations and was archived instead of permanently deleted',
        data: { archived: true, event },
      });
    }

    await Event.deleteOne({ _id: event._id });
    return sendSuccess(res, {
      message: 'Event permanently deleted',
      data: { archived: false, deletedId: event._id },
    });
  } catch (err) {
    return next(err);
  }
}

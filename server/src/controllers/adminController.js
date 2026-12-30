import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import Student from '../models/Student.js';
import { REGISTRATION_STATUS } from '../config/constants.js';
import { sendSuccess } from '../utils/AppError.js';
import { escapeCsvCell } from '../utils/sanitize.js';

function formatIST(dateValue) {
  if (!dateValue) return '';
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(dateValue)) + ' IST'
  );
}

function buildRegistrationFilter(query) {
  const { search = '', event = '', department = '', year = '', status = '' } = query;
  const filter = {};

  if (event && mongoose.isValidObjectId(event)) {
    filter.event = event;
  }
  if (department) {
    filter.department = department;
  }
  if (year) {
    filter.year = year;
  }
  if (status && Object.values(REGISTRATION_STATUS).includes(status)) {
    filter.status = status;
  }
  if (search && typeof search === 'string') {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = { $regex: escaped, $options: 'i' };
    filter.$or = [
      { registrationId: regex },
      { studentName: regex },
      { registerNumber: regex },
      { email: regex },
      { teamName: regex },
    ];
  }

  return filter;
}

export async function getAdminStats(_req, res, next) {
  try {
    const [
      activeEvents,
      archivedEvents,
      confirmedRegistrations,
      cancelledRegistrations,
      totalStudents,
      seatAgg,
    ] = await Promise.all([
      Event.countDocuments({ isArchived: false }),
      Event.countDocuments({ isArchived: true }),
      Registration.countDocuments({ status: REGISTRATION_STATUS.CONFIRMED }),
      Registration.countDocuments({ status: REGISTRATION_STATUS.CANCELLED }),
      Student.countDocuments({}),
      Event.aggregate([
        { $match: { isArchived: false } },
        {
          $group: {
            _id: null,
            totalCapacity: { $sum: '$capacity' },
            totalSeatsTaken: { $sum: '$seatsTaken' },
          },
        },
      ]),
    ]);

    const seats = seatAgg[0] || { totalCapacity: 0, totalSeatsTaken: 0 };

    return sendSuccess(res, {
      message: 'Admin statistics fetched',
      data: {
        stats: {
          activeEvents,
          archivedEvents,
          confirmedRegistrations,
          cancelledRegistrations,
          totalRegistrations: confirmedRegistrations + cancelledRegistrations,
          totalStudents,
          totalCapacity: seats.totalCapacity,
          totalSeatsTaken: seats.totalSeatsTaken,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAdminRegistrations(req, res, next) {
  try {
    const filter = buildRegistrationFilter(req.query);
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const [registrations, total] = await Promise.all([
      Registration.find(filter)
        .populate('event', 'name category startAt venue')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Registration.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: 'Registrations fetched successfully',
      data: {
        registrations,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function exportRegistrationsCsv(req, res, next) {
  try {
    const filter = buildRegistrationFilter(req.query);
    const registrations = await Registration.find(filter)
      .populate('event', 'name category startAt venue')
      .sort({ createdAt: -1 });

    const headers = [
      'Registration ID',
      'Status',
      'Event Name',
      'Category',
      'Event Date (IST)',
      'Venue',
      'Student Name',
      'Register Number',
      'Email',
      'Mobile',
      'College',
      'Department',
      'Year',
      'Team Name',
      'Team Size',
      'Registered At (IST)',
    ];

    const lines = [headers.map(escapeCsvCell).join(',')];
    for (const reg of registrations) {
      const row = [
        reg.registrationId,
        reg.status,
        reg.event?.name || '',
        reg.event?.category || '',
        formatIST(reg.event?.startAt),
        reg.event?.venue || '',
        reg.studentName,
        reg.registerNumber,
        reg.email,
        reg.mobile,
        reg.college,
        reg.department,
        reg.year,
        reg.teamName || '',
        reg.teamSize,
        formatIST(reg.createdAt),
      ];
      lines.push(row.map(escapeCsvCell).join(','));
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="campus-registrations.csv"');
    return res.status(200).send(csvContent);
  } catch (err) {
    return next(err);
  }
}

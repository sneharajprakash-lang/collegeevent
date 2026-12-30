import crypto from 'node:crypto';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { REGISTRATION_STATUS } from '../config/constants.js';
import { AppError, sendSuccess } from '../utils/AppError.js';
import { createRegistrationSchema } from '../utils/validation.js';

function formatIST(dateValue) {
  if (!dateValue) return '—';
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

function generateRegistrationId() {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MEC-${year}-${suffix}`;
}

export async function createRegistration(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const parsed = createRegistrationSchema.parse(req.body);
    if (!mongoose.isValidObjectId(parsed.eventId)) {
      return next(new AppError('Invalid event ID', 400));
    }

    let createdReg = null;

    await session.withTransaction(async () => {
      const event = await Event.findById(parsed.eventId).session(session);
      if (!event || event.isArchived) {
        throw new AppError('Event not found or no longer active', 404);
      }

      const now = new Date();
      if (now > event.registrationDeadline) {
        throw new AppError('Registration deadline has passed for this event', 400);
      }

      const existing = await Registration.findOne({
        student: req.user._id,
        event: event._id,
        status: REGISTRATION_STATUS.CONFIRMED,
      }).session(session);

      if (existing) {
        throw new AppError('You already have a confirmed registration for this event', 409);
      }

      const teamSize = event.isTeamEvent ? parsed.teamSize : 1;
      if (event.isTeamEvent && teamSize > event.maxTeamSize) {
        throw new AppError(`Team size cannot exceed ${event.maxTeamSize} members`, 400);
      }
      if (!event.isTeamEvent && parsed.teamSize > 1) {
        throw new AppError('This is an individual event (team size must be 1)', 400);
      }

      // Atomic seat reservation inside the transaction
      const reservedEvent = await Event.findOneAndUpdate(
        {
          _id: event._id,
          isArchived: false,
          registrationDeadline: { $gte: now },
          $expr: { $lt: ['$seatsTaken', '$capacity'] },
        },
        { $inc: { seatsTaken: 1 } },
        { new: true, session }
      );

      if (!reservedEvent) {
        throw new AppError('This event is full or registration has closed', 400);
      }

      const [registration] = await Registration.create(
        [
          {
            registrationId: generateRegistrationId(),
            student: req.user._id,
            event: event._id,
            registerNumber: parsed.registerNumber,
            studentName: parsed.studentName,
            email: parsed.email,
            mobile: parsed.mobile,
            college: parsed.college,
            department: parsed.department,
            year: parsed.year,
            teamName: event.isTeamEvent ? parsed.teamName : '',
            teamSize,
            status: REGISTRATION_STATUS.CONFIRMED,
          },
        ],
        { session }
      );

      createdReg = await Registration.findById(registration._id)
        .populate('event')
        .session(session);
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Event registration confirmed',
      data: { registration: createdReg },
    });
  } catch (err) {
    return next(err);
  } finally {
    await session.endSession();
  }
}

export async function getMyRegistrations(req, res, next) {
  try {
    const registrations = await Registration.find({ student: req.user._id })
      .populate('event')
      .sort({ createdAt: -1 });

    return sendSuccess(res, {
      message: 'Your registrations fetched successfully',
      data: { registrations },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getRegistrationById(req, res, next) {
  try {
    const reg = await Registration.findById(req.params.id).populate('event');
    if (!reg) {
      return next(new AppError('Registration not found', 404));
    }

    if (req.user.role !== 'admin' && reg.student.toString() !== req.user._id.toString()) {
      return next(new AppError('You do not have permission to view this registration', 403));
    }

    return sendSuccess(res, {
      message: 'Registration fetched successfully',
      data: { registration: reg },
    });
  } catch (err) {
    return next(err);
  }
}

export async function cancelRegistration(req, res, next) {
  const session = await mongoose.startSession();
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(new AppError('Invalid registration ID', 400));
    }

    let updatedReg = null;

    await session.withTransaction(async () => {
      const existing = await Registration.findById(req.params.id).session(session);
      if (!existing) {
        throw new AppError('Registration not found', 404);
      }

      if (existing.student.toString() !== req.user._id.toString()) {
        throw new AppError('You can only cancel your own registrations', 403);
      }

      if (existing.status === REGISTRATION_STATUS.CANCELLED) {
        throw new AppError('This registration is already cancelled', 400);
      }

      const event = await Event.findById(existing.event).session(session);
      if (!event) {
        throw new AppError('Associated event not found', 404);
      }

      if (!event.allowCancellation) {
        throw new AppError('Cancellation is not permitted for this event', 400);
      }

      // Atomic transition from Confirmed -> Cancelled ensures seat is released only once
      const cancelled = await Registration.findOneAndUpdate(
        {
          _id: existing._id,
          student: req.user._id,
          status: REGISTRATION_STATUS.CONFIRMED,
        },
        {
          $set: {
            status: REGISTRATION_STATUS.CANCELLED,
            cancelledAt: new Date(),
          },
        },
        { new: true, session }
      );

      if (!cancelled) {
        throw new AppError('Registration could not be cancelled or was already cancelled', 409);
      }

      await Event.findOneAndUpdate(
        { _id: existing.event, seatsTaken: { $gt: 0 } },
        { $inc: { seatsTaken: -1 } },
        { session }
      );

      updatedReg = await Registration.findById(cancelled._id)
        .populate('event')
        .session(session);
    });

    return sendSuccess(res, {
      message: 'Registration cancelled and seat released',
      data: { registration: updatedReg },
    });
  } catch (err) {
    return next(err);
  } finally {
    await session.endSession();
  }
}

export async function downloadRegistrationPdf(req, res, next) {
  try {
    const reg = await Registration.findById(req.params.id).populate('event');
    if (!reg) {
      return next(new AppError('Registration not found', 404));
    }

    if (req.user.role !== 'admin' && reg.student.toString() !== req.user._id.toString()) {
      return next(new AppError('You do not have permission to download this confirmation', 403));
    }

    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${reg.registrationId}-confirmation.pdf"`
    );
    doc.pipe(res);

    // Header
    doc
      .fillColor('#3730a3')
      .fontSize(20)
      .font('Helvetica-Bold')
      .text('Mailam Engineering College', { align: 'center' });
    doc
      .fillColor('#475569')
      .fontSize(12)
      .font('Helvetica')
      .text('Campus Event Hub — Official Registration Confirmation', { align: 'center' });

    doc.moveDown(1);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cbd5e1').stroke();
    doc.moveDown(1);

    // Registration ID & Status Banner
    doc
      .fillColor('#0f172a')
      .fontSize(14)
      .font('Helvetica-Bold')
      .text(`Registration ID: ${reg.registrationId}`);
    doc
      .fontSize(11)
      .font('Helvetica')
      .fillColor(reg.status === 'Confirmed' ? '#047857' : '#b91c1c')
      .text(`Status: ${reg.status}`);
    doc
      .fillColor('#64748b')
      .fontSize(10)
      .text(`Issued On: ${formatIST(reg.createdAt)}`);

    doc.moveDown(1.2);

    // Event Section
    const evt = reg.event;
    doc.fillColor('#3730a3').fontSize(13).font('Helvetica-Bold').text('Event Details');
    doc.moveDown(0.4);
    const eventRows = [
      ['Event Name', evt?.name || '—'],
      ['Category', evt?.category || '—'],
      ['Date & Time', formatIST(evt?.startAt)],
      ['Venue', evt?.venue || '—'],
      ['Cancellation Allowed', evt?.allowCancellation ? 'Yes' : 'No'],
    ];
    for (const [label, value] of eventRows) {
      doc.fillColor('#475569').fontSize(10).font('Helvetica-Bold').text(`${label}: `, { continued: true });
      doc.fillColor('#0f172a').font('Helvetica').text(String(value));
    }

    doc.moveDown(1.2);

    // Student Section
    doc.fillColor('#3730a3').fontSize(13).font('Helvetica-Bold').text('Participant Details');
    doc.moveDown(0.4);
    const studentRows = [
      ['Student Name', reg.studentName],
      ['Register Number', reg.registerNumber],
      ['Email', reg.email],
      ['Mobile', reg.mobile],
      ['College', reg.college],
      ['Department & Year', `${reg.department} — ${reg.year}`],
    ];
    if (evt?.isTeamEvent) {
      studentRows.push(['Team Name', reg.teamName || '—']);
      studentRows.push(['Team Size', String(reg.teamSize)]);
    }
    for (const [label, value] of studentRows) {
      doc.fillColor('#475569').fontSize(10).font('Helvetica-Bold').text(`${label}: `, { continued: true });
      doc.fillColor('#0f172a').font('Helvetica').text(String(value));
    }

    doc.moveDown(2);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cbd5e1').stroke();
    doc.moveDown(0.6);
    doc
      .fillColor('#64748b')
      .fontSize(9)
      .text(
        'Please present this confirmation PDF along with your college ID card at the event check-in desk.',
        { align: 'center' }
      );

    doc.end();
  } catch (err) {
    return next(err);
  }
}

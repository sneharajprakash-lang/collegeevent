import mongoose from 'mongoose';
import { EVENT_CATEGORIES } from '../config/constants.js';

const eventSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      minlength: [3, 'Event name must be at least 3 characters'],
      maxlength: [150, 'Event name cannot exceed 150 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: EVENT_CATEGORIES,
        message: 'Invalid event category',
      },
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    requirements: {
      type: String,
      default: '',
      trim: true,
      maxlength: [2000, 'Requirements cannot exceed 2000 characters'],
    },
    startAt: {
      type: Date,
      required: [true, 'Event start date and time (UTC) is required'],
      index: true,
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
      maxlength: [200, 'Venue cannot exceed 200 characters'],
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline (UTC) is required'],
      validate: {
        validator(value) {
          return !this.startAt || value <= this.startAt;
        },
        message: 'Registration deadline must be on or before the event start time',
      },
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [10000, 'Capacity cannot exceed 10000'],
    },
    seatsTaken: {
      type: Number,
      default: 0,
      min: [0, 'Seats taken cannot be negative'],
      validate: {
        validator(value) {
          return value <= this.capacity;
        },
        message: 'Seats taken cannot exceed capacity',
      },
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    isTeamEvent: {
      type: Boolean,
      default: false,
    },
    maxTeamSize: {
      type: Number,
      default: 1,
      min: [1, 'Max team size must be at least 1'],
      max: [20, 'Max team size cannot exceed 20'],
    },
    allowCancellation: {
      type: Boolean,
      default: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'events',
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

eventSchema.virtual('availableSeats').get(function () {
  return Math.max(0, this.capacity - this.seatsTaken);
});

const Event = mongoose.model('Event', eventSchema);
export default Event;

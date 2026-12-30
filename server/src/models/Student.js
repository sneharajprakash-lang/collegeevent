import mongoose from 'mongoose';
import { DEPARTMENTS, YEARS } from '../config/constants.js';

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      enum: {
        values: DEPARTMENTS,
        message: 'Invalid department',
      },
    },
    year: {
      type: String,
      required: [true, 'Year is required'],
      enum: {
        values: YEARS,
        message: 'Invalid year of study',
      },
    },
  },
  {
    timestamps: true,
    collection: 'students',
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Student = mongoose.model('Student', studentSchema);
export default Student;
